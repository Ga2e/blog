---
title: 设计模式之桥接:两个维度各自长大,不要乘在一起
description: 3 个渠道 × 4 种通知 = 12 个类的爆炸现场,拆成两条独立的继承轴,3+4=7 个类。
pubDate: 2026-12-11
tags: ['设计模式', 'Java']
draft: false
---

# 桥接:两个维度各自长大,不要乘在一起

## 场景

做一个通知中心。两个维度在同时变化:

- **发送渠道**:短信、邮件、App 推送——未来还会加站内信、企业微信
- **通知内容**:验证码、订单通知、营销文案——运营随时会加新花样

每条通知都要回答两个问题:**发什么**(内容类决定)和**怎么发**(渠道类决定)。

## 痛点:继承的乘法爆炸

最直觉的做法是用继承覆盖所有组合:

```java
SmsVerifyCodeNotice       // 短信发验证码
EmailVerifyCodeNotice     // 邮件发验证码
PushVerifyCodeNotice      // 推送发验证码
SmsOrderNotice            // 短信发订单通知
EmailOrderNotice
PushOrderNotice
SmsMarketingNotice        // 短信发营销文案
EmailMarketingNotice
PushMarketingNotice
```

3 × 3 = 9 个类。**乘法**这个词很关键:每加一种渠道,3 个内容类全部要对应补一份,变成 12 个、15 个;反过来加一种文案,渠道类也全要动。两个维度明明各自独立,却通过继承强行绑在了一起——一个维度的变化,**放大**成另一个维度的手术。

再往深处看,这些类里全是重复:`EmailVerifyCodeNotice` 和 `EmailOrderNotice` 里"连 SMTP、拼 header、发出去"的代码一模一样,只是文案不同。继承体系把两个维度的变化拧成了一股绳。

## 为什么是桥接

桥接的做法:把两个维度**拆成两条独立的继承轴**,让"内容"持有"渠道"的接口引用,组合时再拼:

```java
// 维度 A:怎么发(3 个类)
public interface Sender {
    void send(String text, String to);
}

public class SmsSender implements Sender {
    @Override
    public void send(String text, String to) {
        smsGateway.deliver(to, text);
    }
}

public class EmailSender implements Sender {
    @Override
    public void send(String text, String to) {
        smtpClient.send(to, buildMail(text));
    }
}

public class PushSender implements Sender { /* ... */ }
```

```java
// 维度 B:发什么(3 个类),持有"怎么发"
public abstract class Notice {
    protected Sender sender;                    // 桥:内容侧持有渠道侧

    protected Notice(Sender sender) {
        this.sender = sender;
    }

    public abstract void fire(User user);
}

public class VerifyCodeNotice extends Notice {
    private String code;

    @Override
    public void fire(User user) {
        sender.send("您的验证码是 " + code, user.getPhone());
    }
}

public class OrderNotice extends Notice {
    @Override
    public void fire(User user) {
        sender.send("您的订单已发货", user.getPhone());
    }
}
```

```java
// 组合:9 个类变成 3 + 3 = 6 个,拼出来
new VerifyCodeNotice(new SmsSender()).fire(user);    // 短信验证码
new VerifyCodeNotice(new EmailSender()).fire(user);  // 邮件验证码
new OrderNotice(new PushSender()).fire(user);        // 推送订单通知
```

账算一下:

- 之前:渠道数 × 内容数,12 个类(4 渠道后)
- 现在:渠道数 + 内容数,3 + 3 = 6 个,7 个类含接口
- **加一个渠道 = 1 个类,加一种文案 = 1 个类**,互不牵连

**为什么这么做是对的:两个维度会各自变化,就不该让它们继承到同一棵树上。** 继承是"is-a"的关系,`EmailVerifyCodeNotice` 不是一种独立的生物——它只是"验证码"和"邮件"两个正交属性的组合。继承表达组合关系时,维度数一多必然爆炸;桥接把"组合"从编译期的类爆炸,改成运行期的一行 `new`,变化的轴从乘法降回加法。

## 和适配器长得像,记住这一句就够

两者结构都离不开"持有对方接口",区别在时间点:

- **适配器是事后补救**——接口已经对不上了(第三方 SDK 的方法名和你系统的接口),才包一层翻译
- **桥接是事前设计**——开工时就知道两个维度会各自变,主动拆开,中间用组合连接

一个是补丁,一个是图纸。

## 判断口诀与边界

看到"**二维矩阵式的类爆炸**"(A × B,任何一维单独增加导致全体翻倍),就拆桥。

但要小心**伪二维**:如果两个维度其实不独立(比如"微信发送"只有微信文案能发),硬拆桥会造出永远只出现一种组合的空壳类。桥接的前提是真正的正交——**任何一个 A 都能配任何一个 B**。

## 小结

| | 继承矩阵 | 桥接 |
|---|---|---|
| 类数量 | A × B | A + B |
| 加一个渠道 | B 个新类 | 1 个新类 |
| 维度间关系 | 继承焊死 | 组合拼装 |
| 各维度独立演进 | 不可能 | 天然支持 |

核心一句话:**当两个维度会各自变化时,把它们拆成两条继承轴,让一边持有另一边的接口——类的数量从乘法降为加法。**
