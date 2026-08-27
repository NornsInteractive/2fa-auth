---
trigger: always_on
---

# Release & Version Management Rules (发布与版本管理规则)

## 核心原则 (Core Rule)
**每次重新打包、编译发布（无论是构建 Web 生产包还是编译 Android Release APK）必须自动递增版本号 (Version Code 与 Version Name)，严禁使用未更新的旧版本号重复打包发布。**

## 必须原子同步的 4 处版本定义 (Version Sync Points)
每次版本变更必须同时更新以下所有文件，确保 Android 原生层、Expo 配置、Node 生态与运行时代码版本严格一致：
1. `android/app/build.gradle` (`defaultConfig.versionCode`, `defaultConfig.versionName`)
2. `app.json` (`expo.version`, `expo.android.versionCode`)
3. `package.json` (`version`)
4. `src/utils/updateChecker.ts` (`APP_VERSION_CODE`, `APP_VERSION_NAME`)

## 生产发布标准流程 (Release Workflow)
1. **自动递增并同步版本**：
   - `versionCode` 严格单调递增 (+1)
   - `versionName` 语义化版本号递增 (如 `1.0.3` -> `1.0.4`)
2. **生产环境构建 (Production Build)**：
   - 必须使用 `assembleRelease` 编译经代码混淆、资源优化、剥离符号且启用 Hermes 静态字节码的生产 APK。
   - 严禁将 Debug 包作为生产包发布。
3. **分发平台发布 (Yggdrasil Publish)**：
   - 自动上传 APK 分片至 Yggdrasil 对象存储。
   - 调用版本发布接口 `/api/admin/apps/{APP_ID}/versions`。
   - 验证客户端检查更新 API `/api/v1/app/latest` 确保更新信息已就绪。
4. **统一发布命令**：
   - 统一执行 `python3 scripts/publish-to-yggdrasil.py`（脚本默认自动递增版本号并完成 Web + Android 编译与分发）。
