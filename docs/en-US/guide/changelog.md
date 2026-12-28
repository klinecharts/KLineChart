# 📠 Change Log

## 10.1.2
`2026-12-29`
+ 🐞 Fix a `ReferenceError` during chart initialization in environments without `ResizeObserver`. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the top y-axis tick sometimes disappearing due to accumulated rounding errors when the tick interval is fractional. [@SwastikTripathi](https://github.com/SwastikTripathi)
+ 🐞 Fix `createIndicator` and `createOverlay` modifying the configuration objects passed by callers. [@inj-src](https://github.com/inj-src)
+ 🐞 Fix the built-in `EMV` indicator to use the first period for the rolling sum and the second for the simple moving average of `EMV` (`MAEMV`). [@Ashwani219](https://github.com/Ashwani219)
+ 🐞 Fix the built-in `TRIX` indicator emitting a placeholder `0` that skewed the first `MATRIX` value. [@wavebyrd](https://github.com/wavebyrd)
+ 📝 Correct the documentation for custom indicators to show that `calc` returns `unknown[]` or `Promise<unknown[]>`. [@RamiNoodle733](https://github.com/RamiNoodle733)
+ 📄 Add `LICENSE-EXCEPTION.md`, a license addendum describing usage restrictions for Anthropic and its affiliates. [@liihuu](https://github.com/liihuu)


## 10.1.1
`2026-11-17`
+ 💄 Optimize overlay figure drawing by avoiding repeated event-handler creation and style merging inside the attribute loop. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 💄 Optimize visible-range change notifications by skipping duplicate dispatches and range allocations when the range is unchanged. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix `binarySearchNearest` returning an incorrect index when the target value does not exist. [@liihuu](https://github.com/liihuu)
+ 🐞 Fix `formatBigNumber` not handling values in the trillions and above correctly. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix `formatPrecision` converting an empty string to `0.00`. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix color utilities incorrectly recognizing transparent colors and parsing 3-, 4-, and 8-digit hexadecimal colors. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix indicator last-value labels ignoring the `lastValueMark.text.show` option. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix arc hit testing using only the bounding box of the endpoints, causing incorrect results for long arcs and full circles. [@hakarrr](https://github.com/hakarrr)


## 10.1.0
`2026-10-15`
+ 🆕 Add the `setLayoutOptions(options)` and `getLayoutOptions()` instance methods to update and retrieve default layout options after initialization. [@NemeZZiZZ](https://github.com/NemeZZiZZ) [@liihuu](https://github.com/liihuu)
+ 🆕 Support callbacks for dynamically assigning colors to candlesticks, indicator OHLC bars, and last-price lines and labels. [@liihuu](https://github.com/liihuu)
+ 💄 Optimize time-axis tick generation by selecting and caching ticks by time hierarchy, improving display stability and scrolling performance. [@liihuu](https://github.com/liihuu)
+ 🐞 Fix `scrollByDistance` potentially conflicting with an active fling-scroll animation. [@liihuu](https://github.com/liihuu)
+ 🐞 Fix axis scrolling or scaling stopping when the pointer leaves the axis while dragging. [@joshkeldam](https://github.com/joshkeldam)
+ 🐞 Fix a rapid click far from the previous click potentially not being recognized as a new click sequence. [@joshkeldam](https://github.com/joshkeldam)
+ 🐞 Fix logarithmic y-axis labels and coordinate conversion for ranges containing negative, zero, or sub-1 prices. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix overlay y-axis labels potentially being rendered repeatedly on non-default axes in multi-axis panes. [@liihuu](https://github.com/liihuu)


## 10.0.4
`2026-10-13`
+ 💄 Coalesce indicator recalculations triggered by consecutive data updates in the same event loop, reducing duplicate work during realtime batch updates. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 💄 Round pane heights after separator dragging to prevent subpixel dimensions from causing continuous full repaints. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the pending state not being reset after a layout error, which prevented subsequent layouts from running. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix data loader subscriptions not being removed when a chart is destroyed. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix inaccurate indicator update detection caused by comparing `figures` only by reference. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix drag, zoom, and crosshair state remaining active after a touch gesture is cancelled. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the built-in `BBI` indicator always dividing by 4 when a custom number of parameters is used. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the built-in `CR` indicator not accumulating upward and downward values over the configured period. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix mouse-up and chart-leave events potentially not being dispatched to the original target widget. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix `calcParams` and `figures` sharing references with external objects after indicator overrides, and explicit `undefined` values replacing existing options. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix y-axis width jitter caused by frequently changing realtime label content. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix a potential infinite loop when the y-axis tick interval is smaller than floating-point precision. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix `binarySearchNearest` potentially returning a search-window edge instead of the nearest item when the target value does not exist. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix an exception when setting an unregistered locale; it now falls back to `en-US`. [@NemeZZiZZ](https://github.com/NemeZZiZZ)


## 10.0.3
`2026-08-28`
+ 🆕 Add the `fixedZLevel` overlay option to preserve the configured `zLevel` while hovered. [@Togetic](https://github.com/Togetic)
+ 💄 Optimize default indicator style parsing to reduce repeated calculations during rendering. [@liihuu](https://github.com/liihuu)
+ 🐞 Fix backward data loading not being triggered after forward loading is exhausted. [@firehorseuk](https://github.com/firehorseuk)


## 10.0.2
`2026-08-06`
+ 💄 Optimize path figure parsing and caching to reduce the overhead of repeatedly parsing SVG paths. [@NemeZZiZZ](https://github.com/NemeZZiZZ) [@liihuu](https://github.com/liihuu) 
+ 💄 Optimize value lookup performance for simple fields during formatting. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix an incorrect middle-price formula in the built-in `CR` indicator. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the lookback period and moving average start position in the built-in `ROC` indicator. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the built-in `SAR` indicator resetting its acceleration factor incorrectly on a downtrend-to-uptrend reversal. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix `formatBigNumber` incorrectly formatting negative values and exact magnitude boundaries. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the percentage y-axis potentially producing `NaN` for flat data or a zero base price. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix dragging an overlay control point potentially replacing a valid timestamp with an invalid value. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix y-axis tick label collision detection incorrectly using the x-axis text size. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix repeated `init` calls failing to identify a chart already initialized on the same container. [@NemeZZiZZ](https://github.com/NemeZZiZZ)
+ 🐞 Fix the horizontal position of crosshair path features not accounting for padding. [@liihuu](https://github.com/liihuu) 


## 10.0.1
`2026-08-01`
+ 💄 Improve mobile inertial scrolling for smoother and more consistent animations. [@liihuu](https://github.com/liihuu) 
+ 💄 Improve mobile touch handling to prevent page scrolling and browser navigation gestures while dragging the chart. [@liihuu](https://github.com/liihuu) 
+ 💄 Improve the state and lifecycle management of area chart ripple animations. [@liihuu](https://github.com/liihuu) 
+ 💄 Improve Canvas rendering scheduling, resizing, and device pixel ratio handling. [@liihuu](https://github.com/liihuu) 
+ 🐞 Fix an incorrect formula in the built-in `PVT` indicator. [@snoofox](https://github.com/snoofox)
+ 🐞 Fix `rgbToHex` incorrectly using the red channel value when converting the green and blue channels. [@0-v-0](https://github.com/0-v-0)
+ 🐞 Fix regular expression errors in `hsla` color validation and transparent color detection. [@0-v-0](https://github.com/0-v-0)
+ 🐞 Fix declaration file builds failing in some environments. [@asfand987](https://github.com/asfand987)


## 10.0.0
`2026-07-11`

The current 10.x release is a major upgrade from 9.x. It reorganizes data loading, layout, axes, indicators, overlays, formatting, and style configuration.

### New Features
+ 🆕 Support multiple y-axes. A pane can contain multiple y-axes, and indicators can bind to a specific axis with `indicator.yAxisId`.
+ 🆕 Add instance methods `createYAxis(yAxis)`, `removeYAxis(filter)`, `getYAxes(filter)`, `overrideYAxis(options)`, and `overrideXAxis(options)`.
+ 🆕 Support custom hotkeys, with the new `hotkey` option and APIs such as `setHotkey`, `getHotkey`, `registerHotkey`, and `getSupportedHotkeys`.
+ 🆕 Add continuous drawing mode for overlays, and add the built-in `brush` overlay.
+ 🆕 Support custom thousands separators and decimal-zero folding.
+ 🆕 Support zoom anchors with the `zoomAnchor` option and `setZoomAnchor(anchor)` / `getZoomAnchor()`.
+ 🆕 Add `setDataLoader(loader)` for historical data, realtime data, and backward loading.
+ 🆕 Add `setSymbol(symbol)`, `getSymbol()`, `setPeriod(period)`, and `getPeriod()`.
+ 🆕 Support future time on the x-axis.
+ 🆕 Support y-axis dragging on mobile.
+ 🆕 Support multiple indicators with the same name in the same pane.
+ 🆕 Rewrite the axis module. Custom y-axes can define ranges and ticks.
+ 🆕 Add the `text` figure type for indicators.
+ 🆕 Add `getIndicators(filter)` and `getOverlays(filter)`.
+ 🆕 Add style options including `candle.priceMark.last.extendTexts`, `candle.tooltip.title`, `candle.tooltip.legend`, `indicator.tooltip.title`, `indicator.tooltip.legend`, `crosshair.horizontal.features`, `candle.bar.compareRule`, `indicator.ohlc.compareRule`, and `candle.priceMark.last.compareRule`.
+ 🆕 Add `onIndicatorTooltipFeatureClick` and `onCrosshairFeatureClick` action types.

### Changes
+ 👉 In `init(ds, options)`, `options.layout` is now a default layout configuration object:
  + `layout.barSpaceLimit` configures bar-space limits.
  + `layout.pane` configures default pane options.
  + `layout.yAxis` configures default y-axis options.
+ 👉 `createIndicator(indicator, options?)` is adjusted to `createIndicator(indicator, isStack?)`. Use `indicator.paneId` for pane placement and `indicator.yAxisId` for y-axis binding.
+ 👉 `setPaneOptions(options)` only configures pane options. Use `overrideXAxis(options)`, `overrideYAxis(options)`, or the multi-y-axis APIs for axis configuration.
+ 👉 Add `yAxisId` to the `filter` parameter of `convertToPixel(value, filter?)` and `convertFromPixel(coordinate, filter?)`.
+ 👉 `options.customApi` is renamed to `options.formatter`; `setCustomApi` is renamed to `setFormatter`; `getCustomApi` is renamed to `getFormatter`.
+ 👉 `formatDate(dateTimeFormat, timestamp, format, type)` is changed to `formatDate({ dateTimeFormat, timestamp, template, type })`.
+ 👉 `options.thousandsSeparator` is changed to an object `{ sign, format }`.
+ 👉 `options.decimalFoldThreshold` is changed to `options.decimalFold`.
+ 👉 `getBarSpace()` now returns an object.
+ 👉 `createIndicator` now returns the indicator id.
+ 👉 In custom indicator `createTooltipDataSource`, `values` is renamed to `legends`, and `icons` is renamed to `features`.
+ 👉 `candle.tooltip.icons` is renamed to `candle.tooltip.features`; `indicator.tooltip.icons` is renamed to `indicator.tooltip.features`.
+ 👉 Adjust the calculation logic of the built-in `RSI` indicator.

### Removed
+ 🗑 Remove `utils.drawArc`, `utils.drawCircle`, `utils.drawLine`, `utils.drawPolygon`, `utils.drawRect`, `utils.drawText`, and `utils.drawRectText`. Use `getFigureClass(name)` instead.
+ 🗑 Remove `setPriceVolumePrecision(pricePrecision, volumePrecision)`. Use precision fields in `setSymbol(symbol)`.
+ 🗑 Remove `setLoadMoreData`, `applyNewData`, `applyMoreData`, `updateData`, `setLoadDataCallback`, and `loadMore`. Use `setDataLoader(loader)`.
+ 🗑 Remove `clearData()`. Use `resetData()` to reload data.
+ 🗑 Remove `getIndicatorByPaneId(paneId, name)`. Use `getIndicators(filter)`.
+ 🗑 Remove `getOverlayById(id)`. Use `getOverlays(filter)`.
+ 🗑 Remove `onTooltipIconClick` from `subscribeAction` and `unsubscribeAction`. Use `onCandleTooltipFeatureClick` and `onIndicatorTooltipFeatureClick`.
+ 🗑 Remove style options `yAxis.position`, `yAxis.type`, and `yAxis.inside`. Use default `layout.yAxis` options or instance y-axis APIs.
+ 🗑 Remove style options `candle.tooltip.defaultValue`, `candle.tooltip.custom`, `candle.tooltip.text`, `indicator.tooltip.showName`, `indicator.tooltip.showParams`, `indicator.tooltip.defaultValue`, `indicator.tooltip.text`, and `overlay.rectText`.
+ 🗑 Remove the built-in `rectText` figure. Use `text` instead.

### Fixes and Optimizations
+ 🐞 Fix scrolling when an event falls on a locked overlay.
+ 🐞 Fix overlays that are force-ended during drawing not being restorable through `createOverlay`.
+ 🐞 Fix overlay drawing response in weak magnet mode.
+ 🐞 Fix data callbacks being triggered repeatedly when loading data backward.
+ 🐞 Fix cases where `resize` may not take effect.
+ 🐞 Fix the parameter type of `setZoomAnchor`.
+ 💄 Automatically observe container size changes and call `resize()`.
+ 💄 Optimize ignored figure events in overlay templates so event names align with overlay events.
+ 💄 Optimize indicator calculation tasks.
+ 💄 Optimize mobile scrolling events.
+ 💄 Change the build tool from Rollup to Vite and add `type-check`.

## 9.x

Go to [https://v9.klinecharts.com](https://v9.klinecharts.com) to check the change log for 9.x.

## 8.x

Go to [https://v8.klinecharts.com](https://v8.klinecharts.com) to check the change log for 8.x.

## 7.x

Go to [Github](https://github.com/liihuu/KLineChart/blob/v7.5.0/docs/en/changelog.md) to check the change log for 7.x.

## 6.x

Go to [Github](https://github.com/liihuu/KLineChart/blob/v6.1.0/docs/en/CHANGELOG.md) to check the change log for 6.x.

## 5.x

Go to [Github](https://github.com/liihuu/KLineChart/releases/tag/v5.0.0) to view the 5.x release notes.

## 4.x

Go to [Github](https://github.com/liihuu/KLineChart/releases/tag/v4.0.0) to view the 4.x release notes.
