---
title: 设计模式之组合模式:让树上的每个节点装作"一个东西"
description: 从包裹套包裹的例子讲起:叶子与枝干统一接口后,递归一行搞定,if 从此消失。
pubDate: 2026-12-11
tags: ['设计模式', 'Java']
draft: false
---

# 组合模式:让树上的每个节点装作"一个东西"

## 场景

做一个物流系统,要计算包裹的运费基准——总重量。麻烦在于:包裹里装的可能不是商品,而是**另一个包裹**:

```
大包裹
├── 商品A(2kg)
├── 中间包裹
│   ├── 商品B(1kg)
│   └── 商品C(0.5kg)
└── 商品D(3kg)
```

菜单树、组织架构、商品分类——本质上都是同一种结构:**树**。树上有两种节点,叶子(不能再展开)和枝干(还能展开),而你要对整棵树做统一操作:算重量、算总价、渲染、统计人数。

## 痛点:每多一种类型,多一层 if

不用组合模式,遍历时必须区分两种节点:

```java
public double calcWeight(Box box) {
    double total = 0;
    for (Object item : box.getChildren()) {
        if (item instanceof Product) {
            total += ((Product) item).getWeight();      // 叶子:直接加
        } else if (item instanceof Box) {
            total += calcWeight((Box) item);            // 枝干:递归进去
        } else if (item instanceof GiftCoupon) {        // 新需求:赠品券也要算重量
            total += 0.1;
        }
        // 每加一种节点类型,这里多一个分支
    }
    return total;
}
```

三个问题:

**1. 类型判断泄漏到每一个遍历者。** 算重量的写一遍 if,算体积的再写一遍,打面单的又写一遍。`instanceof` 像野草一样长满代码库。

**2. 深度由数据决定,但代码只写了有限层。** 有人图省事不递归,写两层嵌套循环——数据一旦套到第三层,直接算错。

**3. 叶子和枝干是两种东西,调用方必须操心这个区别。** 这是把树结构的复杂度转嫁给了每一个使用者。

## 为什么是组合模式

组合模式的做法:让叶子和枝干**实现同一个接口**,都有"算重量"的能力。

```java
public interface Node {
    double calcWeight();                       // 叶子和枝干都回答这个问题
}

public class Product implements Node {         // 叶子:直接回答
    private double weight;
    @Override
    public double calcWeight() {
        return weight;
    }
}

public class Box implements Node {             // 枝干:把问题转交给孩子
    private List<Node> children = new ArrayList<>();

    public void add(Node node) { children.add(node); }

    @Override
    public double calcWeight() {
        return children.stream()
                .mapToDouble(Node::calcWeight)
                .sum();
    }
}
```

调用方拿到的是 `Node`,不需要知道它是商品还是包裹:

```java
Box root = new Box();
root.add(new Product(2.0));
Box middle = new Box();
middle.add(new Product(1.0));
middle.add(new Product(0.5));
root.add(middle);
root.add(new Product(3.0));

root.calcWeight();   // 6.5,套多少层都一样
```

注意枝干的实现:它**只管把自己孩子的答案加起来**,不关心孩子是叶子还是又一层枝干——递归自然发生,不管树多深。

三个痛点逐一消解:

**1. instanceof 消失。** 类型判断被多态吸收,遍历者只面对 `Node` 一种东西。新增"赠品券"类型 = 新写一个实现 `Node` 的类,所有遍历代码零改动。

**2. 深度不再是代码问题。** 递归写在枝干类里,数据想套几层套几层。

**3. 调用方只见接口。** 渲染菜单、统计人数,换的只是接口里的方法名,结构一模一样。

**为什么这么做是对的:树结构的本质是"自相似"。** 叶子和枝干在"被处理"这个动作上是同构的——都能回答 calcWeight 这个问题,只是回答方式不同(叶子自己答,枝干汇总答)。组合模式把这个同构显式写成接口,让"递归"从遍历代码的义务,变成数据结构自己的能力。

## 你已经在用它:Vue 组件树

Vue 应用就是组合模式的活标本。`<App>` 套 `<Layout>` 套 `<Page>` 套 `<Button>`,挂载时 Vue 对每个组件统一调 `mount()`——页面和按钮在渲染器眼里是同一种东西,它从不判断"这是页面所以进子级,这是按钮所以输出"。React 的 Fiber 树、DOM 树本身,都是同一个模式。

## 什么时候别用它

树结构必须真实存在才用。两个常见误判:

- **只有一层结构**(列表里全是商品,没有嵌套)——一个 `List<Product>` 就够,组合模式是空转
- **叶子枝干的行为差异太大**,统一接口需要塞进大量"叶子不该问的问题"(比如让商品也实现 `setChildren()`)——接口被污染时,说明这不是自相似结构,别硬套

## 小结

| | instanceof 版 | 组合模式 |
|---|---|---|
| 遍历代码 | 每处都要判断类型 | 一行递归,类型无感 |
| 新增节点类型 | 改所有遍历者 | 加一个实现类 |
| 嵌套深度 | 代码写几层支持几层 | 数据决定,天然无限 |

核心一句话:**当叶子与枝干在某种操作上是同构的,让它们实现同一接口——递归就从遍历者的负担,变成树自己的本能。**
