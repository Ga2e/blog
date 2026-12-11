---
title: 设计模式之适配器:两边接口对不上,中间放一个翻译官
description: 接第三方 SDK 是最常见的适配器现场:你系统认 pay(order),微信 SDK 只会给 unifiedOrder(params)。
pubDate: 2026-12-11
tags: ['设计模式', 'Java']
draft: false
---

# 适配器:两边接口对不上,中间放一个翻译官

## 场景

你的支付系统定义了自己的统一接口,业务代码只认它:

```java
public interface Pay {
    PayResult pay(Order order);
}
```

明天要接微信支付。微信 SDK 给你的却是:

```java
public class WxPaySdk {
    // 方法名不同、参数结构不同、金额单位是分、还有自己的回调协议
    public WxResponse unifiedOrder(WxUnifiedOrderParam param) { ... }
}
```

两边说的是同一件事,但**语言完全不通**。支付宝 SDK 是第三套语言,下个月的银行直连是第四套。

## 痛点:不翻译,业务就得跟着第三方长

硬接的写法,业务代码直接调 SDK:

```java
public void checkout(Order order) {
    WxUnifiedOrderParam param = new WxUnifiedOrderParam();
    param.setBody(order.getTitle());
    param.setTotalFee(order.getAmount().multiply(100).intValue());  // 元转分
    param.setOpenid(order.getUser().getWxOpenid());
    // ...七八个第三方字段,拼装逻辑散落在业务代码里
    WxResponse resp = wxPaySdk.unifiedOrder(param);
    if (!"SUCCESS".equals(resp.getReturnCode())) {
        throw new PayException(resp.getReturnMsg());
    }
}
```

问题立刻显形:

**1. 第三方的字段名长进了你的业务代码。** `totalFee`、`returnCode` 这些只属于微信的概念,出现在订单服务里。哪天换成支付宝,业务代码全文手术。

**2. 第三方的不稳定传染给你。** SDK 升级改了参数结构、金额单位从分改成元、接口废弃换新——每一处变化都直接打进你的 checkout 方法。

**3. 单元测试没法打桩。** 业务代码直接 `new WxPaySdk()`,想测 checkout 就得真调微信,测试又慢又不可控。

这类问题有个专门的名字:**防腐层(Anti-Corruption Layer)**——不让外部模型腐蚀你的领域模型。适配器就是防腐层的核心砖块。

## 为什么是适配器

在两边之间加一个"只做翻译"的类:

```java
public class WechatPayAdapter implements Pay {          // 实现你的接口
    private final WxPaySdk wxSdk;                       // 包住第三方

    public WechatPayAdapter(WxPaySdk wxSdk) {
        this.wxSdk = wxSdk;
    }

    @Override
    public PayResult pay(Order order) {                 // 你的语言进
        WxUnifiedOrderParam param = toWxParam(order);   // 翻译成微信的语言
        WxResponse resp = wxSdk.unifiedOrder(param);
        return fromWxResponse(resp);                    // 微信的回答翻译回来
    }

    private WxUnifiedOrderParam toWxParam(Order order) {
        WxUnifiedOrderParam param = new WxUnifiedOrderParam();
        param.setBody(order.getTitle());
        param.setTotalFee(order.getAmount().multiply(100).intValue());
        param.setOpenid(order.getUser().getWxOpenid());
        return param;
    }

    private PayResult fromWxResponse(WxResponse resp) {
        if (!"SUCCESS".equals(resp.getReturnCode())) {
            throw new PayException(resp.getReturnMsg());
        }
        return PayResult.success(resp.getTransactionId());
    }
}
```

业务代码回到原来的样子:

```java
public void checkout(Order order) {
    PayResult result = payGateway.pay(order);   // 永远只调自己的接口
    // ...
}
```

三个痛点逐一消解:

**1. 字段翻译被关进适配器。** `totalFee`、`returnCode` 只在 `WechatPayAdapter` 里出现。换支付宝 = 写一个 `AlipayPayAdapter implements Pay`,业务代码一行不改——因为业务依赖的是 `Pay` 这份合同,不是任何一家实现。

**2. 第三方的不稳定被隔离。** SDK 升级、字段变更,只波及适配器这一个文件。这就是"防腐"二字的含义。

**3. 测试可以塞假货。** 合同在,就能写 `FakePay implements Pay` 永远返回成功——单元测试毫秒级跑完,不碰外网。接口的最大红利之一就是可替换性。

## 关键顺序:先定合同,再看文档

很多人接第三方时顺序反了:先读 SDK 文档,照着 SDK 的形状设计自己的代码——这是**让防腐层失效的头号原因**。正确顺序:

1. 列出业务需要的 3~5 个操作(比如:创建订单、查订单、查库存)
2. **先定义自己的接口**(用你的领域语言命名方法、用你的模型做参数和返回值)
3. 再去读 SDK 文档,写适配器填这个合同

合同是你画的,第三方来适配你,而不是反过来——这也是依赖倒置:合同(接口)属于业务,实现来自外部世界。

## 和桥接、门面的边界

- **和桥接**:桥接是事前设计(两个维度各自会变,主动拆开);适配器是事后补救(接口已经对不上,才包翻译)。一个是图纸,一个是补丁。
- **和门面(Facade)**:门面是"把多个复杂调用简化成一个入口"(降复杂度);适配器是"让不兼容的接口变得兼容"(改形状)。第三方如果又乱又难调,常常先套门面简化,再用适配器归一——两层各干各的。

## 小结

| | 直接调 SDK | 适配器 |
|---|---|---|
| 第三方概念 | 泄漏到业务代码 | 关在适配器里 |
| 换供应商 | 业务全文手术 | 重写一个适配器 |
| 单元测试 | 真调外网 | Fake 实现打桩 |

核心一句话:**当两边说的是同一件事但语言不通时,别让业务学外语——写一个只做翻译的类,实现你的接口,包住对方的 SDK。**
