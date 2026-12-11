# docs 文档地图（模板）

本目录是需求、验证与回滚资料的统一归档区。开工前按 `AGENTS.md` 顺序先读规格与业务事实文档，再改代码或执行 SQL。

## 目录结构

```
docs/
├── README.md     本文件：文档地图与命名约定
├── spec/         需求与设计（唯一权威来源；frontmatter 入规格图）
├── test/         验证记录（每个功能/每批重构一份）
├── backup/       回滚 SQL、重构前基线与测试原始输出
└── archive/      历史归档（只读追溯，不回流 spec/）
```

## 命名与约定

- spec：`YYYY-MM-DD-<标题>.md`，头部 frontmatter 含 `id/type/title/status/parent`，依赖写 `depends-on`；
- spec 生命周期：`draft`（待确认）→ `approved`（用户已拍板）→ `done`（验收全勾）→ 归档；
- 验证记录：`YYYY-MM-DD-<功能>-验证记录.md`；必须含改动清单、验证命令与实际输出、回滚方式、遗留；
- 大改动交付顺序：现状文字流程图 → 用户确认 → 分步实施，每步一份验证记录。
