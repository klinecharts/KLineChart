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

import type Coordinate from '../common/Coordinate'
import type Nullable from '../common/Nullable'
import type { CandleBarColorCallback, CompareColorCallback, SmoothLineStyle } from '../common/Styles'
import { formatValue } from '../common/utils/format'
import { isFunction, isNumber, isValid } from '../common/utils/typeChecks'

import { eachFigures, type IndicatorFigure, type IndicatorFigureAttrs, type IndicatorFigureStyle, prepareIndicatorFigures } from '../component/Indicator'

import CandleBarView, { type CandleBarOptions } from './CandleBarView'

export default class IndicatorView extends CandleBarView {
  override getCandleBarOptions(): Nullable<CandleBarOptions> {
    const pane = this.getWidget().getPane()
    const chartStore = pane.getChart().getChartStore()
    const indicators = chartStore.getIndicatorsByPaneId(pane.getId())
    for (const indicator of indicators) {
      const yAxis = pane.getYAxisComponentById(indicator.yAxisId)
      if (indicator.shouldOhlc && indicator.visible && !yAxis.isInCandle()) {
        const indicatorStyles = indicator.styles
        const defaultStyles = chartStore.getStyles().indicator
        const customOhlcStyles = indicatorStyles?.ohlc
        const ohlcStyles = isValid(customOhlcStyles) ? customOhlcStyles : defaultStyles.ohlc
        let styles: CandleBarOptions['styles']
        if (isFunction<CompareColorCallback>(ohlcStyles)) {
          styles = ((data) => {
            const color = ohlcStyles(data)
            return { color, borderColor: color, wickColor: color }
          }) satisfies CandleBarColorCallback
        } else {
          const ohlcStyleObject = ohlcStyles as Exclude<typeof ohlcStyles, CompareColorCallback>
          const defaultOhlcStyles = isFunction(defaultStyles.ohlc) ? null : (defaultStyles.ohlc as Exclude<typeof defaultStyles.ohlc, CompareColorCallback>)
          const compareRule = formatValue(ohlcStyleObject, 'compareRule', defaultOhlcStyles?.compareRule) as 'current_open' | 'previous_close'
          const upColor = formatValue(ohlcStyleObject, 'upColor', defaultOhlcStyles?.upColor) as string
          const downColor = formatValue(ohlcStyleObject, 'downColor', defaultOhlcStyles?.downColor) as string
          const noChangeColor = formatValue(ohlcStyleObject, 'noChangeColor', defaultOhlcStyles?.noChangeColor) as string
          styles = {
            compareRule,
            upColor,
            downColor,
            noChangeColor,
            upBorderColor: upColor,
            downBorderColor: downColor,
            noChangeBorderColor: noChangeColor,
            upWickColor: upColor,
            downWickColor: downColor,
            noChangeWickColor: noChangeColor
          }
        }
        return {
          yAxisId: indicator.yAxisId,
          type: 'ohlc',
          styles
        }
      }
    }
    return null
  }

  override drawImp(ctx: CanvasRenderingContext2D): void {
    super.drawImp(ctx)
    const widget = this.getWidget()
    const pane = widget.getPane()
    const chart = pane.getChart()
    const bounding = widget.getBounding()
    const xAxis = chart.getXAxisPane().getXAxisComponent()
    const chartStore = chart.getChartStore()
    const indicators = chartStore.getIndicatorsByPaneId(pane.getId())
    const defaultStyles = chartStore.getStyles().indicator
    const { realFrom } = chartStore.getVisibleRange()
    ctx.save()
    indicators.forEach((indicator) => {
      const yAxis = pane.getYAxisComponentById(indicator.yAxisId)
      if (indicator.visible) {
        if (indicator.zLevel < 0) {
          ctx.globalCompositeOperation = 'destination-over'
        } else {
          ctx.globalCompositeOperation = 'source-over'
        }
        let isCover = false
        if (indicator.draw !== null) {
          ctx.save()
          isCover = indicator.draw({
            ctx,
            chart,
            indicator,
            bounding,
            xAxis,
            yAxis
          })
          ctx.restore()
        }
        if (!isCover) {
          const result = indicator.result
          const preparedFigures = prepareIndicatorFigures(indicator, defaultStyles)
          const lines: Array<Array<{ coordinates: Coordinate[]; styles: Partial<SmoothLineStyle> }>> = []

          const buildCoordinate = (dataIndex: number, x: number): Record<string, number> & { x: number } => {
            const coordinate: Record<string, number> & { x: number } = { x }
            const data = result[dataIndex]
            indicator.figures.forEach(({ key }) => {
              const value = data?.[key]
              if (isNumber(value)) {
                coordinate[key] = yAxis.convertToPixel(value)
              }
            })
            return coordinate
          }
          // The children list starts at `realFrom` and steps one bar at a time, so the
          // previous and current coordinates can be carried forward from the last
          // iteration and only the next bar has to be converted ahead.
          let windowDataIndex = realFrom
          let prevCoordinate = buildCoordinate(windowDataIndex - 1, xAxis.convertToPixel(windowDataIndex - 1))
          let currentCoordinate = buildCoordinate(windowDataIndex, xAxis.convertToPixel(windowDataIndex))

          this.eachChildren((data, barSpace) => {
            const { halfGapBar } = barSpace
            const { dataIndex, x } = data
            if (dataIndex !== windowDataIndex) {
              windowDataIndex = dataIndex
              prevCoordinate = buildCoordinate(dataIndex - 1, xAxis.convertToPixel(dataIndex - 1))
              currentCoordinate = buildCoordinate(dataIndex, x)
            }
            const nextCoordinate = buildCoordinate(dataIndex + 1, xAxis.convertToPixel(dataIndex + 1))
            const prevData = result[dataIndex - 1] ?? null
            const currentData = result[dataIndex] ?? null
            const nextData = result[dataIndex + 1] ?? null
            eachFigures(
              indicator,
              dataIndex,
              barSpace,
              defaultStyles,
              (figure: IndicatorFigure, figureStyles: IndicatorFigureStyle, figureIndex: number) => {
                if (isValid(currentData?.[figure.key])) {
                  const valueY = currentCoordinate[figure.key]
                  let attrs = figure.attrs?.({
                    data: { prev: prevData, current: currentData, next: nextData },
                    coordinate: { prev: prevCoordinate, current: currentCoordinate, next: nextCoordinate },
                    bounding,
                    barSpace,
                    xAxis,
                    yAxis
                  })
                  switch (figure.type) {
                    case 'text': {
                      attrs = {
                        x,
                        y: valueY,
                        text: currentData?.[figure.key],
                        align: 'center',
                        baseline: 'middle',
                        ...attrs
                      }
                      break
                    }
                    case 'circle': {
                      attrs = { x, y: valueY, r: Math.max(1, halfGapBar), ...attrs }
                      break
                    }
                    case 'rect':
                    case 'bar': {
                      const baseValue = figure.baseValue ?? yAxis.getRange().from
                      const baseValueY = yAxis.convertToPixel(baseValue)
                      let height = Math.abs(baseValueY - (valueY as number))
                      if (baseValue !== currentData?.[figure.key]) {
                        height = Math.max(1, height)
                      }
                      let y = 0
                      if (valueY > baseValueY) {
                        y = baseValueY
                      } else {
                        y = valueY
                      }
                      const barWidth = attrs?.width ?? halfGapBar * 2
                      attrs = {
                        x: x - barWidth / 2,
                        y,
                        width: Math.max(1, barWidth),
                        height,
                        ...attrs
                      }
                      break
                    }
                    case 'line': {
                      if (!isValid(lines[figureIndex])) {
                        lines[figureIndex] = []
                      }
                      if (isNumber(currentCoordinate[figure.key]) && isNumber(nextCoordinate[figure.key])) {
                        lines[figureIndex].push({
                          coordinates: attrs?.coordinates ?? [
                            { x: currentCoordinate.x, y: currentCoordinate[figure.key] },
                            { x: nextCoordinate.x, y: nextCoordinate[figure.key] }
                          ],
                          styles: figureStyles as unknown as SmoothLineStyle
                        })
                      }
                      break
                    }
                    default: {
                      break
                    }
                  }
                  const type = figure.type!
                  if (isValid<IndicatorFigureAttrs>(attrs) && type !== 'line') {
                    this.createFigure({
                      name: type === 'bar' ? 'rect' : type,
                      attrs,
                      styles: figureStyles
                    })?.draw(ctx)
                  }
                }
              },
              preparedFigures
            )
            prevCoordinate = currentCoordinate
            currentCoordinate = nextCoordinate
            windowDataIndex = dataIndex + 1
          })

          // merge line and render
          lines.forEach((items) => {
            if (items.length > 1) {
              const mergeLines = [
                {
                  coordinates: [items[0].coordinates[0], items[0].coordinates[1]],
                  styles: items[0].styles
                }
              ]
              for (let i = 1; i < items.length; i++) {
                const lastMergeLine = mergeLines[mergeLines.length - 1]
                const current = items[i]
                const lastMergeLineLastCoordinate = lastMergeLine.coordinates[lastMergeLine.coordinates.length - 1]
                if (
                  lastMergeLineLastCoordinate.x === current.coordinates[0].x &&
                  lastMergeLineLastCoordinate.y === current.coordinates[0].y &&
                  lastMergeLine.styles.style === current.styles.style &&
                  lastMergeLine.styles.color === current.styles.color &&
                  lastMergeLine.styles.size === current.styles.size &&
                  lastMergeLine.styles.smooth === current.styles.smooth &&
                  lastMergeLine.styles.dashedValue?.[0] === current.styles.dashedValue?.[0] &&
                  lastMergeLine.styles.dashedValue?.[1] === current.styles.dashedValue?.[1]
                ) {
                  lastMergeLine.coordinates.push(current.coordinates[1])
                } else {
                  mergeLines.push({
                    coordinates: [current.coordinates[0], current.coordinates[1]],
                    styles: current.styles
                  })
                }
              }
              mergeLines.forEach(({ coordinates, styles }) => {
                this.createFigure({
                  name: 'line',
                  attrs: { coordinates },
                  styles
                })?.draw(ctx)
              })
            }
          })
        }
      }
    })
    ctx.restore()
  }
}
