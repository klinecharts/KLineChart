# 📠 更新日志

## 10.1.2
`2026-12-29`
+ 🐞 修复在不支持 `ResizeObserver` 的环境中初始化图表时抛出 `ReferenceError` 的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 y 轴刻度间隔为小数时，浮点误差累积可能导致最上方刻度缺失的问题。[@SwastikTripathi](https://github.com/SwastikTripathi)
+ 🐞 修复 `createIndicator` 和 `createOverlay` 会修改传入的配置对象的问题。[@inj-src](https://github.com/inj-src)
+ 🐞 修复内置指标 `EMV` 未正确使用两个周期参数的问题。`EMV` 按第一个周期滚动求和，`MAEMV` 按第二个周期计算 `EMV` 的简单移动平均值。[@Ashwani219](https://github.com/Ashwani219)
+ 🐞 修复内置指标 `TRIX` 在数据不足时输出占位值 `0`，导致首个 `MATRIX` 值偏差的问题。[@wavebyrd](https://github.com/wavebyrd)
+ 📝 更正自定义指标 `calc` 的返回类型文档，明确其返回 `unknown[]` 或 `Promise<unknown[]>`。[@RamiNoodle733](https://github.com/RamiNoodle733)
+ 📄 新增 `LICENSE-EXCEPTION.md` 许可附录，列明对 Anthropic 及其关联方的使用限制。[@liihuu](https://github.com/liihuu)


## 10.1.1
`2026-11-17`
+ 💄 优化覆盖物图形绘制，避免在属性循环中重复创建事件处理器和合并样式。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 💄 优化可见范围变更通知，相同范围不再重复分发事件和创建对象。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 `binarySearchNearest` 在目标值不存在时返回错误索引的问题。[@liihuu](https://github.com/liihuu)
+ 🐞 修复 `formatBigNumber` 无法正确处理万亿及以上数值的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 `formatPrecision` 将空字符串格式化为 `0.00` 的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复颜色工具对透明色和 3/4/8 位十六进制颜色解析不正确的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复指标最新值标签未遵循 `lastValueMark.text.show` 配置的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复弧线图形命中测试仅覆盖端点包围盒、导致长弧和整圆判断错误的问题。[@hakarrr](https://github.com/hakarrr)


## 10.1.0
`2026-10-15`
+ 🆕 新增实例方法 `setLayoutOptions(options)` 和 `getLayoutOptions()`，支持在初始化后修改和获取默认布局配置。[@NemeZZiZZ](https://github.com/NemeZZiZZ) [@liihuu](https://github.com/liihuu)
+ 🆕 支持通过回调动态设置蜡烛图、指标 OHLC、最新价线及标签的颜色。[@liihuu](https://github.com/liihuu)
+ 💄 优化时间轴刻度生成：按时间层级选择并缓存刻度，提升滚动时的显示稳定性和性能。[@liihuu](https://github.com/liihuu)
+ 🐞 修复调用 `scrollByDistance` 时可能与尚未结束的惯性滚动发生冲突的问题。[@liihuu](https://github.com/liihuu)
+ 🐞 修复拖动坐标轴时，指针离开坐标轴区域后滚动或缩放会中断的问题。[@joshkeldam](https://github.com/joshkeldam)
+ 🐞 修复在距离上一次点击较远的位置快速点击时，新点击可能未被识别的问题。[@joshkeldam](https://github.com/joshkeldam)
+ 🐞 修复对数 y 轴在包含负数、零或小于 1 的价格时标签和坐标转换异常的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复多 y 轴场景下覆盖物的 y 轴标签可能在非默认轴上重复显示的问题。[@liihuu](https://github.com/liihuu)


## 10.0.4
`2026-10-13`
+ 💄 合并同一事件循环内连续数据更新触发的指标重算，减少实时数据批量更新时的重复计算。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 💄 对拖动分隔线后的窗口高度取整，避免子像素高度导致持续全量重绘。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复布局执行异常后等待状态未重置，导致后续布局不再执行的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复销毁图表时未取消数据加载器订阅的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复指标 `figures` 仅按引用比较导致更新判断不准确的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复触摸手势被取消后仍保留拖动、缩放或十字光标状态的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复内置指标 `BBI` 使用自定义参数数量时仍固定除以 4 的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复内置指标 `CR` 未按计算周期累计上涨值和下跌值的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复鼠标抬起和移出图表时，事件可能未正确分发给原目标组件的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复覆盖指标配置时 `calcParams` 和 `figures` 与外部对象共享引用，以及显式传入 `undefined` 会覆盖已有值的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 y 轴宽度会随实时标签内容频繁抖动的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 y 轴刻度间隔小于浮点数精度时可能陷入死循环的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 `binarySearchNearest` 在目标值不存在时可能返回搜索区间边界，而非最近数据的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复设置未注册语言时可能抛出异常的问题，现在会回退到 `en-US`。[@NemeZZiZZ](https://github.com/NemeZZiZZ)


## 10.0.3
`2026-08-28`
+ 🆕 覆盖物新增 `fixedZLevel` 配置，支持在悬停时保持设定的 `zLevel`。[@Togetic](https://github.com/Togetic)
+ 💄 优化指标默认样式解析，减少渲染过程中的重复计算。[@liihuu](https://github.com/liihuu)
+ 🐞 修复向前加载结束后无法继续触发向后加载的问题。[@firehorseuk](https://github.com/firehorseuk)


## 10.0.2
`2026-08-06`
+ 💄 优化路径图形的解析和缓存，减少重复解析 SVG 路径带来的性能开销。[@NemeZZiZZ](https://github.com/NemeZZiZZ) [@liihuu](https://github.com/liihuu) 
+ 💄 优化简单字段的格式化取值性能。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复内置指标 `CR` 的中间价计算公式错误。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复内置指标 `ROC` 的回看周期和移动平均起始位置错误。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复内置指标 `SAR` 在由下跌趋势反转为上涨趋势时加速因子重置错误。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 `formatBigNumber` 无法正确格式化负数和临界值的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复数据持平或基准价格为 0 时百分比 y 轴可能出现 `NaN` 的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复拖动覆盖物控制点时可能将有效时间戳覆盖为无效值的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复 y 轴刻度文字防重叠计算错误使用 x 轴文字尺寸的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复重复调用 `init` 时无法正确识别已初始化图表的问题。[@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 修复十字光标路径类型功能按钮的水平位置未计入内边距的问题。[@liihuu](https://github.com/liihuu) 


## 10.0.1
`2026-08-01`
+ 💄 优化移动端惯性滚动，使滚动动画更平滑、稳定。[@liihuu](https://github.com/liihuu) 
+ 💄 优化移动端触摸事件处理，避免拖动图表时触发页面滚动或浏览器导航手势。[@liihuu](https://github.com/liihuu) 
+ 💄 优化面积图涟漪动画的状态和生命周期管理。[@liihuu](https://github.com/liihuu) 
+ 💄 优化 Canvas 的渲染调度、尺寸变化和设备像素比处理。[@liihuu](https://github.com/liihuu) 
+ 🐞 修复内置指标 `PVT` 的计算公式错误。[@snoofox](https://github.com/snoofox)
+ 🐞 修复 `rgbToHex` 转换绿色和蓝色通道时错误使用红色通道值的问题。[@0-v-0](https://github.com/0-v-0)
+ 🐞 修复 `hsla` 颜色校验和透明色判断中的正则表达式错误。[@0-v-0](https://github.com/0-v-0)
+ 🐞 修复部分环境下类型声明文件构建失败的问题。[@asfand987](https://github.com/asfand987)


## 10.0.0
`2026-07-11`

当前 10.x 版本相对 9.x 是一次主要版本升级，重点调整了数据接入、布局配置、坐标轴、指标、覆盖物、格式化和样式配置。

### 新特性
+ 🆕 支持多 y 轴。同一窗口可以创建多个 y 轴，指标可以通过 `indicator.yAxisId` 绑定到指定 y 轴。
+ 🆕 新增实例方法 `createYAxis(yAxis)`、`removeYAxis(filter)`、`getYAxes(filter)`、`overrideYAxis(options)` 和 `overrideXAxis(options)`。
+ 🆕 支持自定义快捷键，新增 `hotkey` 初始化配置以及 `setHotkey`、`getHotkey`、`registerHotkey`、`getSupportedHotkeys` 等 API。
+ 🆕 覆盖物支持连续绘制模式，内置覆盖物新增 `brush`。
+ 🆕 支持千分符和小数 0 折叠自定义，新增 `thousandsSeparator`、`decimalFold` 配置以及对应实例 API。
+ 🆕 支持设置缩放锚点，新增 `zoomAnchor` 配置以及 `setZoomAnchor(anchor)`、`getZoomAnchor()`。
+ 🆕 支持通过 `setDataLoader(loader)` 统一接入历史数据、实时数据和向前加载数据。
+ 🆕 支持通过 `setSymbol(symbol)`、`getSymbol()`、`setPeriod(period)`、`getPeriod()` 管理当前标的和周期。
+ 🆕 支持在 x 轴显示未来时间。
+ 🆕 支持移动端拖动 y 轴。
+ 🆕 支持在同一窗口创建多个相同名称的指标。
+ 🆕 重写坐标轴模块，自定义 y 轴支持自定义取值范围和分割信息。
+ 🆕 指标图形新增 `text` 类型，指标 `figures` 可以直接绘制文本。
+ 🆕 新增实例方法 `getIndicators(filter)` 和 `getOverlays(filter)` 用于按条件查询指标和覆盖物。
+ 🆕 新增样式配置 `candle.priceMark.last.extendTexts`、`candle.tooltip.title`、`candle.tooltip.legend`、`indicator.tooltip.title`、`indicator.tooltip.legend`、`crosshair.horizontal.features`、`candle.bar.compareRule`、`indicator.ohlc.compareRule` 和 `candle.priceMark.last.compareRule`。
+ 🆕 实例方法 `subscribeAction` 和 `unsubscribeAction` 的事件类型新增 `onIndicatorTooltipFeatureClick` 和 `onCrosshairFeatureClick`。

### 变更
+ 👉 图表方法 `init(ds, options)` 的 `options.layout` 调整为默认布局配置对象：
  + `layout.barSpaceLimit` 配置柱间距限制。
  + `layout.pane` 配置默认窗口属性。
  + `layout.yAxis` 配置默认 y 轴属性。
+ 👉 实例方法 `createIndicator(indicator, options?)` 调整为 `createIndicator(indicator, isStack?)`。指标所在窗口通过 `indicator.paneId` 指定，绑定的 y 轴通过 `indicator.yAxisId` 指定。
+ 👉 `setPaneOptions(options)` 只负责窗口自身属性，坐标轴配置请使用 `overrideXAxis(options)`、`overrideYAxis(options)` 或多 y 轴相关 API。
+ 👉 `convertToPixel(value, filter?)` 和 `convertFromPixel(coordinate, filter?)` 的 `filter` 新增 `yAxisId`。
+ 👉 `options.customApi` 变更为 `options.formatter`，`setCustomApi` 变更为 `setFormatter`，`getCustomApi` 变更为 `getFormatter`。
+ 👉 `formatDate(dateTimeFormat, timestamp, format, type)` 变更为 `formatDate({ dateTimeFormat, timestamp, template, type })`。
+ 👉 `options.thousandsSeparator` 由简单配置变更为对象 `{ sign, format }`。
+ 👉 `options.decimalFoldThreshold` 变更为 `options.decimalFold`。
+ 👉 `getBarSpace()` 返回值由单值变更为对象。
+ 👉 `createIndicator` 返回值变更为指标 id。
+ 👉 自定义指标 `createTooltipDataSource` 返回值中 `values` 变更为 `legends`，`icons` 变更为 `features`。
+ 👉 样式配置 `candle.tooltip.icons` 变更为 `candle.tooltip.features`，`indicator.tooltip.icons` 变更为 `indicator.tooltip.features`。
+ 👉 内置指标 `RSI` 计算逻辑调整。

### 移除
+ 🗑 删除 `utils.drawArc`、`utils.drawCircle`、`utils.drawLine`、`utils.drawPolygon`、`utils.drawRect`、`utils.drawText` 和 `utils.drawRectText`，请使用 `getFigureClass(name)` 获取图形类。
+ 🗑 删除实例方法 `setPriceVolumePrecision(pricePrecision, volumePrecision)`，请使用 `setSymbol(symbol)` 中的精度配置。
+ 🗑 删除实例方法 `setLoadMoreData`、`applyNewData`、`applyMoreData`、`updateData`、`setLoadDataCallback` 和 `loadMore`，请使用 `setDataLoader(loader)`。
+ 🗑 删除实例方法 `clearData()`，请使用 `resetData()` 重新加载数据。
+ 🗑 删除实例方法 `getIndicatorByPaneId(paneId, name)`，请使用 `getIndicators(filter)`。
+ 🗑 删除实例方法 `getOverlayById(id)`，请使用 `getOverlays(filter)`。
+ 🗑 删除 `subscribeAction` 和 `unsubscribeAction` 中的 `onTooltipIconClick`，请使用 `onCandleTooltipFeatureClick` 和 `onIndicatorTooltipFeatureClick`。
+ 🗑 删除样式配置 `yAxis.position`、`yAxis.type` 和 `yAxis.inside`，请使用 `init` 的 `layout.yAxis` 默认配置或实例 y 轴 API。
+ 🗑 删除样式配置 `candle.tooltip.defaultValue`、`candle.tooltip.custom`、`candle.tooltip.text`、`indicator.tooltip.showName`、`indicator.tooltip.showParams`、`indicator.tooltip.defaultValue`、`indicator.tooltip.text` 和 `overlay.rectText`。
+ 🗑 删除内置基础图形 `rectText`，请使用 `text`。

### 修复与优化
+ 🐞 修复覆盖物锁定状态下，事件落在覆盖物上时无法滚动图表的问题。
+ 🐞 修复强制结束绘制的覆盖物无法通过 `createOverlay` 恢复的问题。
+ 🐞 修复覆盖物弱磁模式下绘制响应问题。
+ 🐞 修复向后加载数据可能无限触发数据请求回调的问题。
+ 🐞 修复 `resize` 可能不生效的问题。
+ 🐞 修复实例 API `setZoomAnchor` 参数类型错误。
+ 💄 图表支持容器尺寸自动监听和自动 `resize()`。
+ 💄 优化覆盖物模版中 `figure` 的事件忽略类型，使事件名和 `overlay` 中的事件名称一致。
+ 💄 优化指标计算任务执行。
+ 💄 优化移动端滚动事件触发。
+ 💄 优化构建流程，构建工具由 Rollup 调整为 Vite，并新增 `type-check` 校验。

## 9.x

去 [https://v9.klinecharts.com](https://v9.klinecharts.com) 上查看。

## 8.x

去 [https://v8.klinecharts.com](https://v8.klinecharts.com) 上查看。

## 7.x

去 [Github](https://github.com/liihuu/KLineChart/blob/v7.5.0/docs/zh-CN/changelog.md) 上查看 7.x 的 Change Log。

## 6.x

去 [Github](https://github.com/liihuu/KLineChart/blob/v6.1.0/docs/zh-CN/CHANGELOG.md) 上查看 6.x 的 Change Log。

## 5.x

去 [Github](https://github.com/liihuu/KLineChart/releases/tag/v5.0.0) 上查看 5.x 的版本记录。

## 4.x

去 [Github](https://github.com/liihuu/KLineChart/releases/tag/v4.0.0) 上查看 4.x 的版本记录。
