# 界面截图索引

[返回项目介绍](../../README.md)

采集日期：**2026-12-09（北京时间）**。41 张 JPEG 来自当前源码构建的本机隔离生产实例，使用无头 Chrome；桌面视口 **1440 × 1000**，移动视口 **390 × 844**，设备像素比 1。移动截图展示响应式布局，不代表手机实机测试。首页另留首屏图，其他页面为整页图。

## 桌面 / 移动逐页对照

| 页面 | 桌面端 | 移动端 |
| --- | --- | --- |
| 中文首页整页 | [查看](desktop-home-zh.jpg) | [查看](mobile-home-full.jpg) |
| 英文首页 | [查看](desktop-home-en.jpg) | [查看](mobile-home-en.jpg) |
| 抠图去背景 | [查看](desktop-remove-background.jpg) | [查看](mobile-remove-background.jpg) |
| 电商图片合规 | [查看](desktop-compliance.jpg) | [查看](mobile-compliance.jpg) |
| AI 商务头像 | [查看](desktop-headshot.jpg) | [查看](mobile-headshot.jpg) |
| AI 内容检测 | [查看](desktop-detector.jpg) | [查看](mobile-detector.jpg) |
| AI 文本人味化 | [查看](desktop-humanize.jpg) | [查看](mobile-humanize.jpg) |
| 营销文案 | [查看](desktop-copy.jpg) | [查看](mobile-copy.jpg) |
| 简历与 ATS 优化 | [查看](desktop-resume.jpg) | [查看](mobile-resume.jpg) |
| 隐私政策与服务条款生成器 | [查看](desktop-policy.jpg) | [查看](mobile-policy.jpg) |
| 积分定价 | [查看](desktop-pricing.jpg) | [查看](mobile-pricing.jpg) |
| 登录 | [查看](desktop-login.jpg) | [查看](mobile-login.jpg) |
| 注册 | [查看](desktop-signup.jpg) | [查看](mobile-signup.jpg) |
| 邮箱验证页 | [查看](desktop-verify-email.jpg) | [查看](mobile-verify-email.jpg) |
| 验证成功 | [查看](desktop-verify-email-success.jpg) | [查看](mobile-verify-email-success.jpg) |
| 工作台：未验证，0 积分 | [查看](desktop-dashboard-unverified.jpg) | [查看](mobile-dashboard-unverified.jpg) |
| 工作台：验证后，15 积分 | [查看](desktop-dashboard.jpg) | [查看](mobile-dashboard.jpg) |
| 积分账单：支付未配置 | [查看](desktop-billing.jpg) | [查看](mobile-billing.jpg) |
| 工作台：保存结果下载入口 | [查看](desktop-dashboard-results.jpg) | [查看](mobile-dashboard-results.jpg) |

## 首屏与导航

| 图片 | 用途 |
| --- | --- |
| [桌面中文首页首屏](desktop-home-preview.jpg) | README 顶部预览 |
| [移动中文首页首屏](mobile-home-zh.jpg) | 窄屏首屏布局 |
| [移动导航抽屉](mobile-navigation.jpg) | 工具入口、语言及主题控件 |

## 展示数据与验证范围

- 使用独立临时 SQLite 和虚构的 `yanceva.example` 邮箱。没有连接开发/生产用户库，也没有读取真实邮件、支付或 AI 密钥。
- 待验证账号、令牌哈希由截图夹具预置；浏览器点击确认后，由实际 Go API 完成验证及一次性 15 积分赠送。没有向真实邮箱发信，不能据此认定 Resend 投递已验收。
- 结果下载截图使用另一份明确的展示夹具：15 积分赠分、2 积分示例使用、13 积分余额和一份标记为示例的 JSON 结果。该记录仅展示下载入口，未调用真实 AI、未发生收费。
- 八个工具展示真实输入表单与页面示例；账单保留支付未配置状态。没有真实生成或充值，截图不作为模型质量和支付验收证明。
- 采集时检查各主页面的状态码、横向溢出、图片加载和浏览器页面异常，未发现异常。页面路径、视口和采集时间见 [采集清单](capture-manifest.json)。该记录是截图时检查，不代替全部业务回归测试。

## 更新方式

页面变化后，使用当前代码构建新的隔离实例，以同名文件覆盖对应桌面与移动截图。首页保留首屏和整页版本；验证流程需要分别保留确认前后状态。确认文字、字体和图片加载完成，再进行截图。更新本页日期、采集清单及主 README 的截图说明。

不要把真实用户资料、服务密钥、会话 Cookie 或可用验证令牌提交到仓库。截图用数据库和浏览器会话均为临时资源，不随文档保存。
