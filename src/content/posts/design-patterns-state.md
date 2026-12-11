---
title: 设计模式之状态模式：把 if-else 变成状态机
description: 用订单流转的真实例子，讲清状态模式解决什么痛点、为什么值得这么做，以及什么时候别用。
pubDate: 2026-12-11
tags: ['设计模式', 'Java']
draft: false
---

# 状态模式：把 if-else 变成状态机

## 场景

做一个电商系统，订单有生命周期。一笔订单从下单到收尾，会经历：

```mermaid
stateDiagram-v2
    [*] --> 待支付
    待支付 --> 已支付: pay()
    待支付 --> 已取消: cancel()
    已支付 --> 已发货: ship()
    已支付 --> 退款中: refund()
    已发货 --> 已完成: confirm()
    已发货 --> 退款中: refund()
    退款中 --> 已退款
    已完成 --> [*]
    已取消 --> [*]
    已退款 --> [*]
```

> 本文的图都用 Mermaid 画：文本写在 Markdown 里，构建时自动渲染成 SVG——改状态图和改代码一样，是改文本，不是拖拽画布。

业务规则跟着状态走：

- **待支付**：可以取消、可以支付；不能发货、不能退款
- **已支付**：可以发货、可以退款；不能取消（钱都收了)
- **已发货**：只能确认收货；退款要走售后流程
- **已完成**：啥都不能干了，只能评价

每个操作（支付、取消、发货、退款）能不能执行，取决于订单**当前处于哪个状态**。

## 痛点：条件分支的雪崩

最直觉的写法，是在订单服务里堆判断:

```java
public class OrderService {

    public void pay(Order order) {
        if (order.getStatus() == PAID) {
            throw new BizException("订单已支付,请勿重复支付");
        }
        if (order.getStatus() == CANCELLED) {
            throw new BizException("已取消订单无法支付");
        }
        if (order.getStatus() == SHIPPED || order.getStatus() == COMPLETED) {
            throw new BizException("订单已发货,无法支付");
        }
        // 待支付才能走到这 —— 终于开始干正事了
        doPay(order);
        order.setStatus(PAID);
    }

    public void ship(Order order) {
        if (order.getStatus() == PENDING) {
            throw new BizException("未支付订单不能发货");
        }
        if (order.getStatus() == CANCELLED || order.getStatus() == REFUNDED) {
            throw new BizException("订单已关闭,不能发货");
        }
        if (order.getStatus() == SHIPPED) {
            throw new BizException("请勿重复发货");
        }
        doShip(order);
        order.setStatus(SHIPPED);
    }

    public void cancel(Order order) { /* 同样一堆 if */ }
    public void refund(Order order) { /* 同样一堆 if */ }
}
```

这种代码一开始看着还行，但很快会烂掉，原因有三个:

**1. 每个方法都是一堆否定句，读不出状态机的全貌。**
想知道"已发货的订单能做什么"，你得把 ship、refund、confirm、comment 四个方法的 if 全部读一遍，在脑子里拼出答案。状态和规则被**打散**在十几个方法里，没有任何一处地方能看到完整的流转图。

**2. 新增状态 = 全文件手术。**
产品说"加一个'退款中'状态"。你要把**每一个方法**的 if 链都检查一遍:refund 里该放行、ship 里该拒绝、pay 里该拒绝……漏改一处，就是一个"已退款订单又被发货"级别的线上事故。

**3. 状态迁移没有守门人。**
`order.setStatus(任何值)` 谁都能调，状态之间的合法迁移（哪些状态能到哪些状态）完全靠每个方法里 if 的排列组合来隐式表达——**规则存在，但没人能看见它**。

本质问题：订单的"行为"明明由"状态"决定，这两个概念却被拆开了——状态是一个 int 字段，行为散落在各个方法里，它们之间的对应关系只能靠 if 来缝。

## 为什么是状态模式

状态模式的做法:**把每个状态抽成一个类，把"这个状态下能做什么、做完了去哪个状态"收进对应的类里**。

```java
// 状态接口:定义这个状态下所有可能的操作
public interface OrderState {
    void pay(OrderContext ctx);
    void ship(OrderContext ctx);
    void cancel(OrderContext ctx);
    void refund(OrderContext ctx);
}
```

```java
// 每个状态一个类,规则集中、自包含
public class PendingPayState implements OrderState {
    @Override
    public void pay(OrderContext ctx) {
        doPay(ctx.getOrder());
        ctx.changeState(new PaidState());        // 迁移规则写在动作旁边
    }
    @Override
    public void ship(OrderContext ctx) {
        throw new BizException("未支付订单不能发货");
    }
    @Override
    public void cancel(OrderContext ctx) {
        doCancel(ctx.getOrder());
        ctx.changeState(new CancelledState());
    }
    @Override
    public void refund(OrderContext ctx) {
        throw new BizException("未支付订单无需退款");
    }
}

public class PaidState implements OrderState {
    @Override
    public void pay(OrderContext ctx) {
        throw new BizException("订单已支付,请勿重复支付");
    }
    @Override
    public void ship(OrderContext ctx) {
        doShip(ctx.getOrder());
        ctx.changeState(new ShippedState());
    }
    @Override
    public void refund(OrderContext ctx) {
        doRefund(ctx.getOrder());
        ctx.changeState(new RefundingState());
    }
    @Override
    public void cancel(OrderContext ctx) {
        throw new BizException("已支付订单不能取消,请走退款");
    }
}
// ShippedState / CompletedState / RefundingState / CancelledState 同理,略
```

订单本身退化成一个薄薄的壳，把请求转交给当前状态对象:

```java
public class OrderContext {
    private OrderState state;          // 当前状态对象
    private Order order;               // 订单数据

    public void pay()   { state.pay(this); }
    public void ship()  { state.ship(this); }
    public void cancel(){ state.cancel(this); }
    public void refund(){ state.refund(this); }

    void changeState(OrderState next) {   // 包级可见,只有状态类能改
        this.state = next;
    }
}
```

调用方从此不再关心状态:

```java
order.pay();     // 合不合法,由当前状态对象决定,外面一行 if 都不用写
order.ship();
```

回到上面三个痛点，逐一消解:

**1. 规则聚合。** "已发货状态能做什么" = 打开 `ShippedState` 这一个类，四段代码全在里面。状态机从"散落在十几个方法里的 if"变成了"七个一眼可见的状态类"。

**2. 新增状态 = 新增一个类。** 加"退款中"：新建 `RefundingState`,在已有状态里补上"谁可以迁移到它"(只有已支付和已发货能退款，改两处），其他状态类一行不动。改动是**加法**，不是**全文件手术**。

**3. 迁移有守门人。** 状态只能通过 `changeState()` 变更，而它是包级可见的——只有状态类能调。非法迁移（比如从"已完成"直接跳"退款中")在结构上就写不出来，不再依赖自觉。

**为什么这么做是对的：变化的轴找对了。** 这个系统里真正会变的是"状态集合及其规则"(产品每季度都在加状态、改规则），而不是操作的数量(pay/ship/cancel 就那几个）。状态模式把变化关进状态类里，操作入口永远稳定——这就是开闭原则落到实处。

## 状态模式 vs 策略模式

两者结构几乎一样（接口 + 一组实现类 + 持有者），区别只有一个:

> **谁决定什么时候切换实现?**

- **策略模式**：调用方在入口就选好了策略，运行期间**不切换**——你选了满减优惠，这笔订单从头到尾都是满减。
- **状态模式**：当前实现**自己决定**下一步去哪——`PaidState.ship()` 干完活，自己把自己换成 `ShippedState`。切换是行为的一部分。

判断口诀:**调用方选好的用策略，会自己流转的用状态。**

## 什么时候别用它

状态模式不是免费的，它用"类的数量"换"规则的清晰"。满足这几个条件才值得:

- 状态 **4 个以上**(两三个状态，一个 switch 更直白)
- 状态之间的规则**复杂且常变**(今天能取消，明天不能)
- 迁移路径有**明确的合法性要求**(不能从已完成跳退款)

反例：一个开关只有开/关两种状态，规则永远不变——上状态模式就是过度设计，一个 boolean 加两个 if 就够了。

## 小结

| | if-else 版 | 状态模式 |
|---|---|---|
| 规则在哪 | 散落十几个方法 | 聚在每个状态类 |
| 加状态 | 每个方法都改 | 加一个类 + 少量接线 |
| 非法迁移 | 靠 if 拦截 | 结构上写不出来 |
| 可读性 | 需脑补全图 | 状态类即流转图 |

核心一句话:**当"同一个操作在不同状态下行为不同"时，别让 if 去缝状态和行为，让每个状态自己成为对象，把规则带在身上。**
