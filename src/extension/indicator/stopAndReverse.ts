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

import { formatValue } from '../../common/utils/format'

import type { IndicatorTemplate } from '../../component/Indicator'

interface Sar {
  sar?: number
  high: number
  low: number
}

const stopAndReverse: IndicatorTemplate<Sar, number> = {
  name: 'SAR',
  shortName: 'SAR',
  series: 'price',
  calcParams: [2, 2, 20],
  precision: 2,
  shouldOhlc: true,
  figures: [
    {
      key: 'sar',
      title: 'SAR: ',
      type: 'circle',
      styles: ({ data, indicator, defaultStyles }) => {
        const { current } = data
        const sar = current?.sar ?? Number.MIN_SAFE_INTEGER
        const halfHL = ((current?.high ?? 0) + (current?.low ?? 0)) / 2
        const color = sar < halfHL ? (formatValue(indicator.styles, 'circles[0].upColor', defaultStyles!.circles[0].upColor) as string) : (formatValue(indicator.styles, 'circles[0].downColor', defaultStyles!.circles[0].downColor) as string)
        return { color }
      }
    }
  ],
  calc: (dataList, indicator) => {
    const params = indicator.calcParams
    const startAf = params[0] / 100
    const step = params[1] / 100
    const maxAf = params[2] / 100

    // Wilder's Parabolic SAR, the same steps as TradingView's ta.sar:
    // today's SAR comes only from yesterday's SAR, EP and AF, and it never
    // goes past the two previous bars' extremes.
    let af = startAf
    // Extreme point of the current trend
    let ep = 0
    // true: SAR sits below price (up trend)
    let isBelow = false
    let sar = 0
    return dataList.map((kLineData, i) => {
      const high = kLineData.high
      const low = kLineData.low
      if (i === 0) {
        // One bar is not enough to pick a trend
        return { high, low }
      }
      const prev = dataList[i - 1]
      let isFirstTrendBar = false
      if (i === 1) {
        if (kLineData.close > prev.close) {
          isBelow = true
          ep = high
          sar = prev.low
        } else {
          isBelow = false
          ep = low
          sar = prev.high
        }
        af = startAf
        isFirstTrendBar = true
      }

      sar = sar + af * (ep - sar)

      // Reverse when this bar crosses the SAR
      if (isBelow) {
        if (sar > low) {
          isFirstTrendBar = true
          isBelow = false
          sar = Math.max(high, ep)
          ep = low
          af = startAf
        }
      } else if (sar < high) {
        isFirstTrendBar = true
        isBelow = true
        sar = Math.min(low, ep)
        ep = high
        af = startAf
      }

      // A new extreme moves EP and speeds up AF, from the next bar on
      if (!isFirstTrendBar) {
        if (isBelow) {
          if (high > ep) {
            ep = high
            af = Math.min(af + step, maxAf)
          }
        } else if (low < ep) {
          ep = low
          af = Math.min(af + step, maxAf)
        }
      }

      // SAR may not go past the extremes of the two previous bars
      const prev2 = i > 1 ? dataList[i - 2] : prev
      if (isBelow) {
        sar = Math.min(sar, prev.low, prev2.low)
      } else {
        sar = Math.max(sar, prev.high, prev2.high)
      }
      return { high, low, sar }
    })
  }
}

export default stopAndReverse
