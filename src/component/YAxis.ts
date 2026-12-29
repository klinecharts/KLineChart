/**
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at

 * http://www.apache.org/licenses/LICENSE-2.0

 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type Bounding from '../common/Bounding'
import type Nullable from '../common/Nullable'
import { SymbolDefaultPrecisionConstants } from '../common/SymbolInfo'
import { calcTextWidth } from '../common/utils/canvas'
import { formatPrecision } from '../common/utils/format'
import { getPrecision, index10, log10, nice, round } from '../common/utils/number'
import { isFunction, isNumber, isString, isValid, merge } from '../common/utils/typeChecks'
import type DrawPane from '../pane/DrawPane'
import { PaneIdConstants } from '../pane/types'
import AxisImp, { type Axis, type AxisCreateRangeCallback, type AxisMinSpanCallback, type AxisOverride, type AxisPosition, type AxisRange, type AxisTemplate, type AxisTick, type AxisValueToValueCallback, TICK_COUNT } from './Axis'

import type { Indicator } from './Indicator'

export type YAxisTemplate = AxisTemplate

export type YAxisOverride = AxisOverride & { needWidget?: boolean }

export const Y_AXIS_ID_PREFIX = 'yAxis_'

export interface YAxis extends Axis, Required<YAxisTemplate> {
  isFromZero: () => boolean
  isInCandle: () => boolean
  convertToNicePixel: (value: number) => number
}

export type YAxisConstructor = new (parent: DrawPane) => YAxis

const Y_AXIS_WIDTH_GRID_PX = 4
const Y_AXIS_WIDTH_SETTLE_MS = 400

/**
 * Replace every digit with a fixed representative so the measured width depends
 * on the label's shape (length), not on which digits it currently holds.
 */
function stableWidthText(text: string, reserveSign: boolean): string {
  const stable = text.replace(/[0-9]/g, '8')
  return reserveSign && !stable.includes('-') ? `-${stable}` : stable
}

/**
 * The widest label the crosshair can produce within the current decade of the
 * range — the decade's top over whichever end is larger in magnitude. It does
 * not move while the range drifts inside a decade and changes once when the
 * data genuinely changes magnitude.
 */
function widthAnchorValue(range: AxisRange): number {
  const { displayFrom, displayTo } = range
  const magnitude = Math.max(Math.abs(displayFrom), Math.abs(displayTo))
  if (!Number.isFinite(magnitude) || magnitude === 0) {
    return displayTo
  }
  const anchored = 9.99 * index10(Math.floor(log10(magnitude)))
  return displayFrom < 0 || displayTo < 0 ? -anchored : anchored
}

export default abstract class YAxisImp extends AxisImp implements YAxis {
  id = ''
  paneId = ''
  reverse = false
  inside = false
  position: AxisPosition = 'right'
  gap = {
    top: 0.2,
    bottom: 0.1
  }

  private _settledWidth: Nullable<number> = null
  private _settledWidthLastNeededAt = 0

  createRange: AxisCreateRangeCallback = (params) => params.defaultRange
  minSpan: AxisMinSpanCallback = (precision) => index10(-precision)
  valueToRealValue: AxisValueToValueCallback = (value) => value
  realValueToDisplayValue: AxisValueToValueCallback = (value) => value
  displayValueToRealValue: AxisValueToValueCallback = (value) => value
  realValueToValue: AxisValueToValueCallback = (value) => value
  displayValueToText: (value: number, precision: number) => string = (value, precision) => formatPrecision(value, precision)

  constructor(parent: DrawPane, yAxis: YAxisTemplate) {
    super(parent)
    const { minSpan, valueToRealValue, realValueToDisplayValue, displayValueToRealValue, realValueToValue, displayValueToText, ...others } = yAxis

    if (isFunction(minSpan)) {
      this.minSpan = minSpan
    }
    if (isFunction(valueToRealValue)) {
      this.valueToRealValue = valueToRealValue
    }
    if (isFunction(realValueToDisplayValue)) {
      this.realValueToDisplayValue = realValueToDisplayValue
    }
    if (isFunction(displayValueToRealValue)) {
      this.displayValueToRealValue = displayValueToRealValue
    }
    if (isFunction(realValueToValue)) {
      this.realValueToValue = realValueToValue
    }
    if (isFunction(displayValueToText)) {
      this.displayValueToText = displayValueToText
    }

    this.override(others)
  }

  override(yAxis: AxisOverride): void {
    const { id, name, gap, ...others } = yAxis
    if (isValid(id) && this.id.length === 0) {
      this.id = id
    }
    if (!isString(this.name) && isString(name)) {
      this.name = name
    }
    merge(this.gap, gap)
    merge(this, others)
  }

  private _getIndicatorsByYAxisIds(): Indicator[] {
    const parent = this.getParent()
    const ids = new Set([this.id])
    if (parent.isManualYAxis(this.id)) {
      const defaultYAxisId = parent.getDefaultYAxisId()
      if (isValid(defaultYAxisId)) {
        ids.add(defaultYAxisId)
      }
    }
    return parent
      .getChart()
      .getChartStore()
      .getIndicatorsByPaneId(parent.getId())
      .filter((indicator) => ids.has(indicator.yAxisId))
  }

  private _shouldUseCandleData(): boolean {
    const parent = this.getParent()
    return this.isInCandle() && (parent.isDefaultYAxis(this.id) || parent.isManualYAxis(this.id))
  }

  protected override createRangeImp(): AxisRange {
    const parent = this.getParent()
    const chart = parent.getChart()
    const chartStore = chart.getChartStore()
    const paneId = parent.getId()
    let min = Number.MAX_SAFE_INTEGER
    let max = Number.MIN_SAFE_INTEGER
    let shouldOhlc = false
    let specifyMin = Number.MAX_SAFE_INTEGER
    let specifyMax = Number.MIN_SAFE_INTEGER
    let indicatorPrecision = Number.MAX_SAFE_INTEGER
    const indicators = this._getIndicatorsByYAxisIds()
    indicators.forEach((indicator) => {
      shouldOhlc ||= indicator.shouldOhlc
      indicatorPrecision = Math.min(indicatorPrecision, indicator.precision)
      if (isNumber(indicator.minValue)) {
        specifyMin = Math.min(specifyMin, indicator.minValue)
      }
      if (isNumber(indicator.maxValue)) {
        specifyMax = Math.max(specifyMax, indicator.maxValue)
      }
    })

    let precision = 4
    const inCandle = this.isInCandle()
    if (inCandle) {
      const pricePrecision = chartStore.getSymbol()?.pricePrecision ?? SymbolDefaultPrecisionConstants.PRICE
      if (indicatorPrecision !== Number.MAX_SAFE_INTEGER) {
        precision = Math.min(indicatorPrecision, pricePrecision)
      } else {
        precision = pricePrecision
      }
    } else {
      if (indicatorPrecision !== Number.MAX_SAFE_INTEGER) {
        precision = indicatorPrecision
      }
    }
    const visibleRangeDataList = chartStore.getVisibleRangeDataList()
    const candleStyles = chart.getStyles().candle
    const isArea = candleStyles.type === 'area'
    const areaValueKey = candleStyles.area.value
    const shouldUseCandleData = this._shouldUseCandleData()
    const shouldCompareHighLow = (shouldUseCandleData && !isArea) || (!inCandle && shouldOhlc)
    visibleRangeDataList.forEach((visibleData) => {
      const dataIndex = visibleData.dataIndex
      const data = visibleData.data.current
      if (isValid(data)) {
        if (shouldCompareHighLow) {
          if (isNumber(data.low)) {
            min = Math.min(min, data.low)
          }
          if (isNumber(data.high)) {
            max = Math.max(max, data.high)
          }
        }
        if (shouldUseCandleData && isArea) {
          const value = data[areaValueKey]
          if (isNumber(value)) {
            min = Math.min(min, value)
            max = Math.max(max, value)
          }
        }
      }
      indicators.forEach(({ result, figures }) => {
        const data = result[dataIndex] ?? {}
        figures.forEach((figure) => {
          const value = data[figure.key]
          if (isNumber(value)) {
            min = Math.min(min, value)
            max = Math.max(max, value)
          }
        })
      })
    })

    if (min !== Number.MAX_SAFE_INTEGER && max !== Number.MIN_SAFE_INTEGER) {
      min = Math.min(specifyMin, min)
      max = Math.max(specifyMax, max)
    } else {
      min = 0
      max = 10
    }
    const defaultDiff = max - min
    const defaultRange = {
      from: min,
      to: max,
      range: defaultDiff,
      realFrom: min,
      realTo: max,
      realRange: defaultDiff,
      displayFrom: min,
      displayTo: max,
      displayRange: defaultDiff
    }

    const range = this.createRange({
      chart,
      paneId,
      defaultRange
    })
    let realFrom = range.realFrom
    let realTo = range.realTo
    let realRange = range.realRange
    const minSpan = this.minSpan(precision)
    if (realFrom === realTo || realRange < minSpan) {
      const minCheck = specifyMin === realFrom
      const maxCheck = specifyMax === realTo
      const halfTickCount = TICK_COUNT / 2
      realFrom = minCheck ? realFrom : maxCheck ? realFrom - TICK_COUNT * minSpan : realFrom - halfTickCount * minSpan
      realTo = maxCheck ? realTo : minCheck ? realTo + TICK_COUNT * minSpan : realTo + halfTickCount * minSpan
    }

    const height = this.getBounding().height
    const { top, bottom } = this.gap
    let topRate = top
    if (topRate >= 1) {
      topRate = topRate / height
    }
    let bottomRate = bottom
    if (bottomRate >= 1) {
      bottomRate = bottomRate / height
    }
    realRange = realTo - realFrom
    realFrom = realFrom - realRange * bottomRate
    realTo = realTo + realRange * topRate

    const from = this.realValueToValue(realFrom, { range })
    const to = this.realValueToValue(realTo, { range })
    const displayFrom = this.realValueToDisplayValue(realFrom, { range })
    const displayTo = this.realValueToDisplayValue(realTo, { range })
    return {
      from,
      to,
      range: to - from,
      realFrom,
      realTo,
      realRange: realTo - realFrom,
      displayFrom,
      displayTo,
      displayRange: displayTo - displayFrom
    }
  }

  /**
   * 是否是蜡烛图轴
   * @return {boolean}
   */
  isInCandle(): boolean {
    return this.getParent().getId() === PaneIdConstants.CANDLE
  }

  /**
   * 是否从y轴0开始
   * @return {boolean}
   */
  isFromZero(): boolean {
    return (this.position === 'left' && this.inside) || (this.position === 'right' && !this.inside)
  }

  protected override createTicksImp(): AxisTick[] {
    const range = this.getRange()
    const { displayFrom, displayTo, displayRange } = range
    const ticks: AxisTick[] = []

    if (displayRange >= 0) {
      const interval = nice(displayRange / TICK_COUNT)
      const precision = getPrecision(interval)

      const first = round(Math.ceil(displayFrom / interval) * interval, precision)
      const last = round(Math.floor(displayTo / interval) * interval, precision)
      let n = 0
      let f = first

      if (interval !== 0) {
        while (f <= last) {
          const v = f.toFixed(precision)
          ticks[n] = { text: v, coord: 0, value: v }
          ++n
          // Computed from first rather than by adding interval to the previous tick: the sum
          // drifts, e.g. -0.3 + 0.1 * 6 steps gives 0.30000000000000004, which is above last
          // and dropped the top tick
          const next = round(first + n * interval, precision)
          if (next === f) {
            break
          }
          f = next
        }
      }
    }

    const pane = this.getParent()
    const height = this.getBounding().height
    const chartStore = pane.getChart().getChartStore()
    const optimalTicks: AxisTick[] = []
    const indicators = this._getIndicatorsByYAxisIds()
    const styles = chartStore.getStyles()
    let precision = 0
    let shouldFormatBigNumber = false
    if (this._shouldUseCandleData()) {
      precision = chartStore.getSymbol()?.pricePrecision ?? SymbolDefaultPrecisionConstants.PRICE
    } else {
      indicators.forEach((indicator) => {
        precision = Math.max(precision, indicator.precision)
        shouldFormatBigNumber ||= indicator.shouldFormatBigNumber
      })
    }
    const formatter = chartStore.getInnerFormatter()
    const thousandsSeparator = chartStore.getThousandsSeparator()
    const decimalFold = chartStore.getDecimalFold()
    const textHeight = styles.yAxis.tickText.size
    let validY = NaN
    ticks.forEach(({ value }) => {
      let v = this.displayValueToText(+value, precision)
      const y = this.convertToPixel(this.realValueToValue(this.displayValueToRealValue(+value, { range }), { range }))
      if (shouldFormatBigNumber) {
        v = formatter.formatBigNumber(value)
      }
      v = decimalFold.format(thousandsSeparator.format(v))
      const validYNumber = isNumber(validY)
      if (y > textHeight && y < height - textHeight && ((validYNumber && Math.abs(validY - y) > textHeight * 2) || !validYNumber)) {
        optimalTicks.push({ text: v, coord: y, value })
        validY = y
      }
    })
    if (isFunction(this.createTicks)) {
      return this.createTicks({
        range: this.getRange(),
        bounding: this.getBounding(),
        defaultTicks: optimalTicks
      })
    }
    return optimalTicks
  }

  override getAutoSize(): number {
    const pane = this.getParent()
    const chart = pane.getChart()
    const chartStore = chart.getChartStore()
    const styles = chartStore.getStyles()
    const yAxisStyles = styles.yAxis
    const width = yAxisStyles.size
    if (width !== 'auto') {
      return width
    }
    let yAxisWidth = 0
    if (yAxisStyles.show) {
      if (yAxisStyles.axisLine.show) {
        yAxisWidth += yAxisStyles.axisLine.size
      }
      if (yAxisStyles.tickLine.show) {
        yAxisWidth += yAxisStyles.tickLine.length
      }
      if (yAxisStyles.tickText.show) {
        let textWidth = 0
        this.getTicks().forEach((tick) => {
          textWidth = Math.max(textWidth, calcTextWidth(tick.text, yAxisStyles.tickText.size, yAxisStyles.tickText.weight, yAxisStyles.tickText.family))
        })
        yAxisWidth += yAxisStyles.tickText.marginStart + yAxisStyles.tickText.marginEnd + textWidth
      }
    }

    const priceMarkStyles = styles.candle.priceMark
    const lastPriceMarkTextVisible = priceMarkStyles.show && priceMarkStyles.last.show && priceMarkStyles.last.text.show
    let lastPriceTextWidth = 0

    const crosshairStyles = styles.crosshair
    const crosshairHorizontalTextVisible = crosshairStyles.show && crosshairStyles.horizontal.show && crosshairStyles.horizontal.text.show
    let crosshairHorizontalTextWidth = 0

    if (lastPriceMarkTextVisible || crosshairHorizontalTextVisible) {
      const pricePrecision = chartStore.getSymbol()?.pricePrecision ?? SymbolDefaultPrecisionConstants.PRICE
      const max = widthAnchorValue(this.getRange())

      if (lastPriceMarkTextVisible) {
        const dataList = chartStore.getDataList()
        const data = dataList[dataList.length - 1]
        if (isValid(data)) {
          const { paddingLeft, paddingRight, size, family, weight } = priceMarkStyles.last.text
          lastPriceTextWidth = paddingLeft + calcTextWidth(stableWidthText(formatPrecision(data.close, pricePrecision), false), size, weight, family) + paddingRight
          const formatExtendText = chartStore.getInnerFormatter().formatExtendText
          priceMarkStyles.last.extendTexts.forEach((item, index) => {
            const text = formatExtendText({ type: 'last_price', data, index })
            if (text.length > 0 && item.show) {
              lastPriceTextWidth = Math.max(lastPriceTextWidth, item.paddingLeft + calcTextWidth(text, item.size, item.weight, item.family) + item.paddingRight)
            }
          })
        }
      }

      if (crosshairHorizontalTextVisible) {
        const indicators = this._getIndicatorsByYAxisIds()
        let indicatorPrecision = 0
        let shouldFormatBigNumber = false
        indicators.forEach((indicator) => {
          indicatorPrecision = Math.max(indicator.precision, indicatorPrecision)
          shouldFormatBigNumber ||= indicator.shouldFormatBigNumber
        })
        let precision = 2
        if (this._shouldUseCandleData()) {
          const lastValueMarkStyles = styles.indicator.lastValueMark
          if (lastValueMarkStyles.show && lastValueMarkStyles.text.show) {
            precision = Math.max(indicatorPrecision, pricePrecision)
          } else {
            precision = pricePrecision
          }
        } else {
          precision = indicatorPrecision
        }
        let valueText = formatPrecision(max, precision)
        if (shouldFormatBigNumber) {
          valueText = chartStore.getInnerFormatter().formatBigNumber(valueText)
        }
        valueText = chartStore.getDecimalFold().format(valueText)
        valueText = stableWidthText(valueText, this.getRange().displayFrom < 0 || this.getRange().displayTo < 0)
        crosshairHorizontalTextWidth +=
          crosshairStyles.horizontal.text.paddingLeft + crosshairStyles.horizontal.text.paddingRight + crosshairStyles.horizontal.text.borderSize * 2 + calcTextWidth(valueText, crosshairStyles.horizontal.text.size, crosshairStyles.horizontal.text.weight, crosshairStyles.horizontal.text.family)
      }
    }
    return this._settleWidth(Math.max(yAxisWidth, lastPriceTextWidth, crosshairHorizontalTextWidth))
  }

  /**
   * Grow immediately (a label must always fit) but shrink only after the wider
   * label has been gone for a quiet moment, rounded up to a small pixel grid so
   * digit noise cannot move the column.
   */
  private _settleWidth(measured: number): number {
    if (!Number.isFinite(measured) || measured <= 0) {
      return measured
    }
    const wanted = Math.ceil(measured / Y_AXIS_WIDTH_GRID_PX) * Y_AXIS_WIDTH_GRID_PX
    const now = Date.now()
    const held = this._settledWidth
    if (held === null || wanted > held) {
      this._settledWidth = wanted
      this._settledWidthLastNeededAt = now
      return wanted
    }
    // The stamp records when the held width was last NEEDED: the wait to give
    // the room back starts when the wide label leaves and restarts if one returns.
    if (wanted === held) {
      this._settledWidthLastNeededAt = now
      return held
    }
    if (now - this._settledWidthLastNeededAt >= Y_AXIS_WIDTH_SETTLE_MS) {
      this._settledWidth = wanted
      this._settledWidthLastNeededAt = now
      return wanted
    }
    return held
  }

  protected override getBounding(): Bounding {
    return this.getParent().getYAxisWidgetById(this.id)?.getBounding() ?? this.getParent().getMainWidget().getBounding()
  }

  convertFromPixel(pixel: number): number {
    const height = this.getBounding().height
    const range = this.getRange()
    const { realFrom, realRange } = range
    const rate = this.reverse ? pixel / height : 1 - pixel / height
    const realValue = rate * realRange + realFrom
    return this.realValueToValue(realValue, { range })
  }

  convertToPixel(value: number): number {
    const range = this.getRange()
    const realValue = this.valueToRealValue(value, { range })
    const height = this.getBounding().height
    const { realFrom, realRange } = range
    const rate = (realValue - realFrom) / realRange
    return this.reverse ? Math.round(rate * height) : Math.round((1 - rate) * height)
  }

  convertToNicePixel(value: number): number {
    const height = this.getBounding().height
    const pixel = this.convertToPixel(value)
    return Math.round(Math.max(height * 0.05, Math.min(pixel, height * 0.98)))
  }

  static extend(template: YAxisTemplate): YAxisConstructor {
    class Custom extends YAxisImp {
      constructor(parent: DrawPane) {
        super(parent, template)
      }
    }
    return Custom
  }
}
