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

import type { ActionCallback, ActionType } from './common/Action'
import Animation from './common/Animation'
import type BarSpace from './common/BarSpace'
import type Bounding from './common/Bounding'
import { createDefaultBounding } from './common/Bounding'
import type Coordinate from './common/Coordinate'
import type Crosshair from './common/Crosshair'
import type { KLineData } from './common/Data'
import type { DataLoader } from './common/DataLoader'
import type DeepPartial from './common/DeepPartial'
import type DeepRequired from './common/DeepRequired'
import type ExcludePickPartial from './common/ExcludePickPartial'
import type Nullable from './common/Nullable'
import type { Period } from './common/Period'
import type PickPartial from './common/PickPartial'
import type Point from './common/Point'
import type { Styles } from './common/Styles'
import type { SymbolInfo } from './common/SymbolInfo'
import { UpdateLevel } from './common/Updater'
import { getPixelRatio } from './common/utils/canvas'
import { cancelAnimationFrame, DEFAULT_REQUEST_ID, requestAnimationFrame } from './common/utils/compatible'
import { createDom } from './common/utils/dom'
import { createId } from './common/utils/id'
import { logWarn } from './common/utils/logger'
import { binarySearchNearest } from './common/utils/number'
import { isArray, isNumber, isString, isValid } from './common/utils/typeChecks'
import type VisibleRange from './common/VisibleRange'
import type AxisImp from './component/Axis'
import type { Indicator, IndicatorCreate, IndicatorFilter, IndicatorOverride } from './component/Indicator'
import type { Overlay, OverlayCreate, OverlayFilter, OverlayOverride } from './component/Overlay'
import type { XAxisOverride } from './component/XAxis'
import { Y_AXIS_ID_PREFIX, type YAxis, type YAxisOverride } from './component/YAxis'
import Event from './Event'
import { getIndicatorClass } from './extension/indicator/index'
import type { DecimalFold, Formatter, Hotkey, Layout, Options, ThousandsSeparator, ZoomAnchor, ZoomAnchorType } from './Options'
import CandlePane from './pane/CandlePane'
import type DrawPane from './pane/DrawPane'
import IndicatorPane from './pane/IndicatorPane'
import SeparatorPane from './pane/SeparatorPane'
import { PaneIdConstants, type PaneOptions } from './pane/types'
import XAxisPane from './pane/XAxisPane'
import ChartStore, { SCALE_MULTIPLIER, type Store } from './Store'

export type DomPosition = 'root' | 'main' | 'yAxis'

export interface ConvertFilter {
  paneId?: string
  yAxisId?: string
  absolute?: boolean
}

export interface YAxisFilter {
  paneId?: string
  id?: string
  name?: string
}

export interface DomFilter {
  paneId: string
  position?: DomPosition
}

export interface Chart extends Store {
  id: string
  getDom: (paneId?: string, position?: DomPosition) => Nullable<HTMLElement>
  getSize: (paneId?: string, position?: DomPosition) => Nullable<Bounding>
  createIndicator: (value: string | IndicatorCreate, isStack?: boolean) => Nullable<string>
  getIndicators: (filter?: IndicatorFilter) => Indicator[]
  createOverlay: (value: string | OverlayCreate | Array<string | OverlayCreate>) => Nullable<string> | Array<Nullable<string>>
  getOverlays: (filter?: OverlayFilter) => Overlay[]
  setPaneOptions: (options: Partial<PaneOptions>) => void
  createYAxis: (yAxis: YAxisOverride) => Nullable<string>
  removeYAxis: (filter: YAxisFilter) => boolean
  getYAxes: (filter: YAxisFilter) => YAxis[]
  overrideYAxis: (xAxis: YAxisOverride) => void
  overrideXAxis: (yAxis: XAxisOverride) => void
  getPaneOptions: (id?: string) => Nullable<PaneOptions> | PaneOptions[]
  scrollByDistance: (distance: number, animationDuration?: number) => void
  scrollToRealTime: (animationDuration?: number) => void
  scrollToDataIndex: (dataIndex: number, animationDuration?: number) => void
  scrollToTimestamp: (timestamp: number, animationDuration?: number) => void
  zoomAtCoordinate: (scale: number, coordinate?: Coordinate, animationDuration?: number) => void
  zoomAtDataIndex: (scale: number, dataIndex: number, animationDuration?: number) => void
  zoomAtTimestamp: (scale: number, timestamp: number, animationDuration?: number) => void
  convertToPixel: (points: Partial<Point> | Array<Partial<Point>>, filter?: ConvertFilter) => Partial<Coordinate> | Array<Partial<Coordinate>>
  convertFromPixel: (coordinates: Array<Partial<Coordinate>>, filter?: ConvertFilter) => Partial<Point> | Array<Partial<Point>>
  executeAction: (type: ActionType, data: Crosshair) => void
  subscribeAction: (type: ActionType, callback: ActionCallback) => void
  unsubscribeAction: (type: ActionType, callback?: ActionCallback) => void
  getConvertPictureUrl: (includeOverlay?: boolean, type?: 'png' | 'jpeg' | 'bmp', backgroundColor?: string) => string
  resize: () => void
}

export default class ChartImp implements Chart {
  id: string

  private _container: HTMLElement
  private _chartContainer: HTMLElement
  private readonly _chartBounding = createDefaultBounding()
  private readonly _chartEvent: Event
  private readonly _chartStore: ChartStore
  private _drawPanes: DrawPane[] = []
  private readonly _candlePane: CandlePane
  private readonly _xAxisPane: XAxisPane
  private readonly _separatorPanes = new Map<DrawPane, SeparatorPane>()

  private _layoutUpdateOptions = {
    sort: true,
    measureHeight: true,
    measureWidth: true,
    secondMeasureWidth: false,
    update: true,
    buildYAxisTick: false,
    forceBuildYAxisTick: false
  }

  private _layoutPending = false

  private _resizeObserver: Nullable<ResizeObserver> = null

  private _resizeRequestAnimationId = DEFAULT_REQUEST_ID

  private readonly _scheduleResize = (): void => {
    if (this._resizeRequestAnimationId === DEFAULT_REQUEST_ID) {
      this._resizeRequestAnimationId = requestAnimationFrame(() => {
        this._resizeRequestAnimationId = DEFAULT_REQUEST_ID
        if (this._chartBounding.width !== Math.floor(this._chartContainer.clientWidth) || this._chartBounding.height !== Math.floor(this._chartContainer.clientHeight)) {
          this.resize()
        }
      })
    }
  }

  constructor(container: HTMLElement, options?: Options) {
    this._initContainer(container)
    this._chartEvent = new Event(this._chartContainer, this)
    this._chartStore = new ChartStore(this, options)
    const layoutOptions = this._chartStore.getLayoutOptions()
    const paneOptions = layoutOptions.pane
    this._candlePane = this._createPane<CandlePane>(CandlePane, { ...paneOptions, id: PaneIdConstants.CANDLE })
    this._candlePane.createOrOverrideYAxis({ ...layoutOptions.yAxis, id: createId(Y_AXIS_ID_PREFIX) })
    this._xAxisPane = this._createPane<XAxisPane>(XAxisPane, { ...paneOptions, id: PaneIdConstants.X_AXIS, order: Number.MAX_SAFE_INTEGER })
    this._layout()
    this._initResizeListener()
  }

  private _initContainer(container: HTMLElement): void {
    this._container = container
    this._chartContainer = createDom('div', {
      position: 'relative',
      width: '100%',
      height: '100%',
      outline: 'none',
      borderStyle: 'none',
      cursor: 'crosshair',
      boxSizing: 'border-box',
      userSelect: 'none',
      webkitUserSelect: 'none',
      overflow: 'hidden',
      touchAction: 'none',
      overscrollBehavior: 'none',
      // @ts-ignore
      msUserSelect: 'none',
      MozUserSelect: 'none',
      webkitTapHighlightColor: 'transparent'
    })
    this._chartContainer.tabIndex = 1
    container.appendChild(this._chartContainer)
    this._cacheChartBounding()
  }

  private _cacheChartBounding(): void {
    this._chartBounding.width = Math.floor(this._chartContainer.clientWidth)
    this._chartBounding.height = Math.floor(this._chartContainer.clientHeight)
  }

  private _initResizeListener(): void {
    // Reference the global with typeof: reading an undeclared ResizeObserver throws a
    // ReferenceError, which made the fallback below unreachable in environments without it.
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => {
        this._scheduleResize()
      })
      this._resizeObserver.observe(this._chartContainer)
    } else {
      window.addEventListener('resize', this._scheduleResize)
    }
  }

  private _createPane<P extends DrawPane>(DrawPaneClass: new (chart: ChartImp, options: PaneOptions) => P, options: PaneOptions): P {
    const pane = new DrawPaneClass(this, options)
    this._drawPanes.push(pane)
    return pane
  }

  getDrawPaneById(paneId: string): Nullable<DrawPane> {
    if (paneId === PaneIdConstants.CANDLE) {
      return this._candlePane
    }
    if (paneId === PaneIdConstants.X_AXIS) {
      return this._xAxisPane
    }
    const pane = this._drawPanes.find((p) => p.getId() === paneId)
    return pane ?? null
  }

  getContainer(): HTMLElement {
    return this._container
  }

  getChartStore(): ChartStore {
    return this._chartStore
  }

  getXAxisPane(): XAxisPane {
    return this._xAxisPane
  }

  getDrawPanes(): DrawPane[] {
    return this._drawPanes
  }

  getSeparatorPanes(): Map<DrawPane, SeparatorPane> {
    return this._separatorPanes
  }

  layout(options: { sort?: boolean; measureHeight?: boolean; measureWidth?: boolean; secondMeasureWidth?: boolean; update?: boolean; buildYAxisTick?: boolean; forceBuildYAxisTick?: boolean }): void {
    if (options.sort ?? false) {
      this._layoutUpdateOptions.sort = options.sort!
    }
    if (options.measureHeight ?? false) {
      this._layoutUpdateOptions.measureHeight = options.measureHeight!
    }
    if (options.measureWidth ?? false) {
      this._layoutUpdateOptions.measureWidth = options.measureWidth!
    }
    if (options.secondMeasureWidth ?? false) {
      this._layoutUpdateOptions.secondMeasureWidth = options.secondMeasureWidth!
    }
    if (options.update ?? false) {
      this._layoutUpdateOptions.update = options.update!
    }
    if (options.buildYAxisTick ?? false) {
      this._layoutUpdateOptions.buildYAxisTick = options.buildYAxisTick!
    }
    if (options.forceBuildYAxisTick ?? false) {
      this._layoutUpdateOptions.forceBuildYAxisTick = options.forceBuildYAxisTick!
    }
    if (!this._layoutPending) {
      this._layoutPending = true
      Promise.resolve()
        .then((_) => {
          try {
            this._layout()
          } finally {
            this._layoutPending = false
          }
        })
        .catch((_: unknown) => {
          // todo
        })
    }
  }

  private _layout(): void {
    const { sort, measureHeight, measureWidth, secondMeasureWidth, update, buildYAxisTick, forceBuildYAxisTick } = this._layoutUpdateOptions
    if (sort) {
      while (isValid(this._chartContainer.firstChild)) {
        this._chartContainer.removeChild(this._chartContainer.firstChild)
      }
      this._separatorPanes.clear()
      this._drawPanes.sort((a, b) => a.getOptions().order - b.getOptions().order)
      let prevPane: Nullable<DrawPane> = null
      this._drawPanes.forEach((pane) => {
        if (pane.getId() !== PaneIdConstants.X_AXIS) {
          if (isValid(prevPane)) {
            const separatorPane = new SeparatorPane(this, '', prevPane, pane)
            this._chartContainer.appendChild(separatorPane.getContainer())
            this._separatorPanes.set(pane, separatorPane)
          }
          prevPane = pane
        }
        this._chartContainer.appendChild(pane.getContainer())
      })
    }
    if (measureHeight) {
      const totalHeight = this._chartBounding.height
      const separatorSize = this.getStyles().separator.size
      const xAxisHeight = this._xAxisPane.getXAxisComponent().getAutoSize()
      const contentPanes = this._drawPanes.filter((pane) => pane.getId() !== PaneIdConstants.X_AXIS)
      const maximizedPane = contentPanes.find((pane) => pane.getOptions().state === 'maximize')
      let remainingHeight = Math.max(totalHeight - xAxisHeight, 0)
      const paneHeights = new Map<DrawPane, number>()
      let actualSeparatorSize = separatorSize
      if (isValid(maximizedPane)) {
        actualSeparatorSize = 0
        contentPanes.forEach((pane) => {
          paneHeights.set(pane, pane === maximizedPane ? remainingHeight : 0)
        })
      } else {
        remainingHeight = Math.max(remainingHeight - this._separatorPanes.size * separatorSize, 0)
        const flexiblePane = contentPanes.find((pane) => pane.getId() === PaneIdConstants.CANDLE && pane.getOptions().state === 'normal') ?? contentPanes.find((pane) => pane.getOptions().state === 'normal')
        contentPanes.forEach((pane) => {
          if (pane === flexiblePane) {
            return
          }
          const options = pane.getOptions()
          let paneHeight = options.minHeight
          if (options.state === 'normal') {
            paneHeight = Math.max(options.minHeight, options.height)
            const availableHeight = Math.max(remainingHeight, 0)
            if (paneHeight > availableHeight) {
              paneHeight = availableHeight
            }
          }
          remainingHeight -= paneHeight
          paneHeights.set(pane, paneHeight)
        })
        if (isValid(flexiblePane)) {
          paneHeights.set(flexiblePane, Math.max(remainingHeight, 0))
        }
      }
      this._drawPanes.forEach((pane) => {
        if (pane.getId() !== PaneIdConstants.X_AXIS) {
          pane.setBounding({ height: paneHeights.get(pane) ?? 0 })
        }
      })

      this._xAxisPane.setBounding({ height: xAxisHeight })

      let top = 0
      this._drawPanes.forEach((pane) => {
        const separatorPane = this._separatorPanes.get(pane)
        if (isValid(separatorPane)) {
          separatorPane.setBounding({ height: actualSeparatorSize, top })
          top += actualSeparatorSize
        }
        pane.setBounding({ top })
        top += pane.getBounding().height
      })
    }

    const buildYAxisTickAndMeasureWidth = (): void => {
      let forceMeasureWidth = measureWidth
      if (buildYAxisTick || forceBuildYAxisTick) {
        this._drawPanes.forEach((pane) => {
          pane.getYAxisComponents().forEach((axis) => {
            const success = (axis as unknown as AxisImp).buildTicks(forceBuildYAxisTick)
            forceMeasureWidth ||= success
          })
        })
      }
      if (forceMeasureWidth) {
        const totalWidth = this._chartBounding.width
        const styles = this.getStyles()

        const leftOutsideYAxisWidths: number[] = []
        const leftInsideYAxisWidths: number[] = []
        const rightInsideYAxisWidths: number[] = []
        const rightOutsideYAxisWidths: number[] = []

        const updateColumnWidth = (widths: number[], index: number, width: number): void => {
          widths[index] = Math.max(widths[index] ?? 0, width)
        }

        this._drawPanes.forEach((pane) => {
          const leftOutsideAxes: YAxis[] = []
          const leftInsideAxes: YAxis[] = []
          const rightInsideAxes: YAxis[] = []
          const rightOutsideAxes: YAxis[] = []
          if (pane.getId() !== PaneIdConstants.X_AXIS) {
            pane.getWidgetYAxisComponents().forEach((axis) => {
              const yAxis = axis
              if (yAxis.position === 'left') {
                if (yAxis.inside) {
                  leftInsideAxes.push(yAxis)
                } else {
                  leftOutsideAxes.push(yAxis)
                }
              } else {
                if (yAxis.inside) {
                  rightInsideAxes.push(yAxis)
                } else {
                  rightOutsideAxes.push(yAxis)
                }
              }
            })
          }

          leftOutsideAxes.forEach((yAxis, index) => {
            updateColumnWidth(leftOutsideYAxisWidths, index, yAxis.getAutoSize())
          })
          leftInsideAxes.forEach((yAxis, index) => {
            updateColumnWidth(leftInsideYAxisWidths, index, yAxis.getAutoSize())
          })
          rightInsideAxes.forEach((yAxis, index) => {
            updateColumnWidth(rightInsideYAxisWidths, index, yAxis.getAutoSize())
          })
          rightOutsideAxes.forEach((yAxis, index) => {
            updateColumnWidth(rightOutsideYAxisWidths, index, yAxis.getAutoSize())
          })
        })

        const leftYAxisWidth = leftOutsideYAxisWidths.reduce((total, width) => total + width, 0)
        const rightYAxisWidth = rightOutsideYAxisWidths.reduce((total, width) => total + width, 0)

        let mainWidth = totalWidth
        let mainLeft = 0
        let mainRight = 0
        mainWidth -= leftYAxisWidth
        mainLeft = leftYAxisWidth

        mainWidth -= rightYAxisWidth
        mainRight = rightYAxisWidth

        this._chartStore.setTotalBarSpace(mainWidth)

        const paneBounding = { width: totalWidth }
        const mainBounding = { width: mainWidth, left: mainLeft, right: mainRight }
        const leftYAxisBounding = { width: leftYAxisWidth }
        const rightYAxisBounding = { width: rightYAxisWidth }
        const separatorFill = styles.separator.fill
        let separatorBounding: Partial<Bounding> = {}
        if (!separatorFill) {
          separatorBounding = mainBounding
        } else {
          separatorBounding = paneBounding
        }
        this._drawPanes.forEach((pane) => {
          this._separatorPanes.get(pane)?.setBounding(separatorBounding)
          const yAxisBounding: Record<string, Partial<Bounding>> = {}
          let leftOutsideOffset = 0
          let leftInsideOffset = 0
          let rightInsideOffset = 0
          let rightOutsideOffset = 0
          const leftOutsideAxes: YAxis[] = []
          const leftInsideAxes: YAxis[] = []
          const rightInsideAxes: YAxis[] = []
          const rightOutsideAxes: YAxis[] = []
          if (pane.getId() !== PaneIdConstants.X_AXIS) {
            pane.getWidgetYAxisComponents().forEach((axis) => {
              const yAxis = axis
              if (yAxis.position === 'left') {
                if (yAxis.inside) {
                  leftInsideAxes.push(yAxis)
                } else {
                  leftOutsideAxes.push(yAxis)
                }
              } else {
                if (yAxis.inside) {
                  rightInsideAxes.push(yAxis)
                } else {
                  rightOutsideAxes.push(yAxis)
                }
              }
            })
          }

          const paneLeftOutsideYAxisWidth = leftOutsideAxes.reduce((total, _yAxis, index) => total + (leftOutsideYAxisWidths[index] ?? 0), 0)
          leftOutsideOffset = leftYAxisWidth - paneLeftOutsideYAxisWidth
          for (let index = leftOutsideAxes.length - 1; index >= 0; index--) {
            const yAxis = leftOutsideAxes[index]
            const width = leftOutsideYAxisWidths[index] ?? 0
            yAxisBounding[yAxis.id] = { width, left: leftOutsideOffset }
            leftOutsideOffset += width
          }
          leftInsideAxes.forEach((yAxis, index) => {
            const width = leftInsideYAxisWidths[index] ?? 0
            yAxisBounding[yAxis.id] = { width, left: mainLeft + leftInsideOffset }
            leftInsideOffset += width
          })
          rightInsideAxes.forEach((yAxis, index) => {
            const width = rightInsideYAxisWidths[index] ?? 0
            rightInsideOffset += width
            yAxisBounding[yAxis.id] = { width, left: mainLeft + mainWidth - rightInsideOffset }
          })
          rightOutsideAxes.forEach((yAxis, index) => {
            const width = rightOutsideYAxisWidths[index] ?? 0
            yAxisBounding[yAxis.id] = { width, left: mainLeft + mainWidth + rightOutsideOffset }
            rightOutsideOffset += width
          })
          pane.setYAxesBounding(yAxisBounding)
          pane.setBounding(paneBounding, mainBounding, leftYAxisBounding, rightYAxisBounding)
        })
      }
    }
    buildYAxisTickAndMeasureWidth()
    if (secondMeasureWidth) {
      buildYAxisTickAndMeasureWidth()
    }
    if (update) {
      ;(this._xAxisPane.getXAxisComponent() as unknown as AxisImp).buildTicks(true)
      this.updatePane(UpdateLevel.All)
    }
    this._layoutUpdateOptions = {
      sort: false,
      measureHeight: false,
      measureWidth: false,
      secondMeasureWidth: false,
      update: false,
      buildYAxisTick: false,
      forceBuildYAxisTick: false
    }
  }

  updatePane(level: UpdateLevel, paneId?: string): void {
    if (isValid(paneId)) {
      const pane = this.getDrawPaneById(paneId)
      pane?.update(level)
    } else {
      this._drawPanes.forEach((pane) => {
        pane.update(level)
        this._separatorPanes.get(pane)?.update(level)
      })
    }
  }

  getDom(paneId?: string, position?: DomPosition): Nullable<HTMLElement> {
    if (isValid(paneId)) {
      const pane = this.getDrawPaneById(paneId)
      if (isValid(pane)) {
        const pos = position ?? 'root'
        switch (pos) {
          case 'root': {
            return pane.getContainer()
          }
          case 'main': {
            return pane.getMainWidget().getContainer()
          }
          case 'yAxis': {
            return pane.getYAxisWidget()?.getContainer() ?? null
          }
        }
      }
    } else {
      return this._chartContainer
    }
    return null
  }

  getSize(paneId?: string, position?: DomPosition): Nullable<Bounding> {
    if (isValid(paneId)) {
      const pane = this.getDrawPaneById(paneId)
      if (isValid(pane)) {
        const pos = position ?? 'root'
        switch (pos) {
          case 'root': {
            return pane.getBounding()
          }
          case 'main': {
            return pane.getMainWidget().getBounding()
          }
          case 'yAxis': {
            return pane.getYAxisWidget()?.getBounding() ?? null
          }
        }
      }
    } else {
      return this._chartBounding
    }
    return null
  }

  private _resetYAxisAutoCalcTickFlag(): void {
    this._drawPanes.forEach((pane) => {
      pane.getYAxisComponents().forEach((axis) => {
        ;(axis as unknown as AxisImp).setAutoCalcTickFlag(true)
      })
    })
  }

  setSymbol(symbol: PickPartial<SymbolInfo, 'pricePrecision' | 'volumePrecision'>): void {
    if (symbol !== this.getSymbol()) {
      this._resetYAxisAutoCalcTickFlag()
      this._chartStore.setSymbol(symbol)
    }
  }

  getSymbol(): Nullable<SymbolInfo> {
    return this._chartStore.getSymbol()
  }

  setPeriod(period: Period): void {
    if (period !== this.getPeriod()) {
      this._resetYAxisAutoCalcTickFlag()
      this._chartStore.setPeriod(period)
    }
  }

  getPeriod(): Nullable<Period> {
    return this._chartStore.getPeriod()
  }

  setStyles(value: string | DeepPartial<Styles>): void {
    this._setOptions(() => {
      this._chartStore.setStyles(value)
    })
  }

  getStyles(): Styles {
    return this._chartStore.getStyles()
  }

  setLayoutOptions(layout: DeepPartial<Layout>): void {
    const cap = layout.pixelRatioCap
    if (cap !== undefined) {
      if (!(typeof cap === 'number' && cap > 0)) {
        logWarn('setLayoutOptions', 'layout.pixelRatioCap', 'pixelRatioCap must be a positive number!!!')
        delete layout.pixelRatioCap
      }
    }
    this._chartStore.setLayoutOptions(layout)
    if (typeof cap === 'number' && cap > 0) {
      this._drawPanes.forEach((pane) => {
        pane.refreshPixelRatio()
      })
    }
  }

  getLayoutOptions(): DeepRequired<Layout> {
    return this._chartStore.getLayoutOptions()
  }

  setFormatter(formatter: Partial<Formatter>): void {
    this._setOptions(() => {
      this._chartStore.setFormatter(formatter)
    })
  }

  getFormatter(): Formatter {
    return this._chartStore.getFormatter()
  }

  setLocale(locale: string): void {
    this._setOptions(() => {
      this._chartStore.setLocale(locale)
    })
  }

  getLocale(): string {
    return this._chartStore.getLocale()
  }

  setTimezone(timezone: string): void {
    this._setOptions(() => {
      this._chartStore.setTimezone(timezone)
    })
  }

  getTimezone(): string {
    return this._chartStore.getTimezone()
  }

  setThousandsSeparator(thousandsSeparator: Partial<ThousandsSeparator>): void {
    this._setOptions(() => {
      this._chartStore.setThousandsSeparator(thousandsSeparator)
    })
  }

  getThousandsSeparator(): ThousandsSeparator {
    return this._chartStore.getThousandsSeparator()
  }

  setDecimalFold(decimalFold: Partial<DecimalFold>): void {
    this._setOptions(() => {
      this._chartStore.setDecimalFold(decimalFold)
    })
  }

  getDecimalFold(): DecimalFold {
    return this._chartStore.getDecimalFold()
  }

  setHotkey(hotkey: Partial<Hotkey>): void {
    this._chartStore.setHotkey(hotkey)
  }

  getHotkey(): Hotkey {
    return this._chartStore.getHotkey()
  }

  getHotKey(): Hotkey {
    return this._chartStore.getHotKey()
  }

  private _setOptions(fuc: () => void): void {
    fuc()
    this.layout({
      measureHeight: true,
      measureWidth: true,
      update: true,
      buildYAxisTick: true,
      forceBuildYAxisTick: true
    })
  }

  setOffsetRightDistance(distance: number): void {
    this._chartStore.setOffsetRightDistance(distance, true)
  }

  getOffsetRightDistance(): number {
    return this._chartStore.getOffsetRightDistance()
  }

  setMaxOffsetLeftDistance(distance: number): void {
    if (distance < 0) {
      logWarn('setMaxOffsetLeftDistance', 'distance', 'distance must greater than zero!!!')
      return
    }
    this._chartStore.setMaxOffsetLeftDistance(distance)
  }

  setMaxOffsetRightDistance(distance: number): void {
    if (distance < 0) {
      logWarn('setMaxOffsetRightDistance', 'distance', 'distance must greater than zero!!!')
      return
    }
    this._chartStore.setMaxOffsetRightDistance(distance)
  }

  setLeftMinVisibleBarCount(barCount: number): void {
    if (barCount < 0) {
      logWarn('setLeftMinVisibleBarCount', 'barCount', 'barCount must greater than zero!!!')
      return
    }
    this._chartStore.setLeftMinVisibleBarCount(Math.ceil(barCount))
  }

  setRightMinVisibleBarCount(barCount: number): void {
    if (barCount < 0) {
      logWarn('setRightMinVisibleBarCount', 'barCount', 'barCount must greater than zero!!!')
      return
    }
    this._chartStore.setRightMinVisibleBarCount(Math.ceil(barCount))
  }

  setBarSpace(space: number): void {
    this._chartStore.setBarSpace(space)
  }

  getBarSpace(): BarSpace {
    return this._chartStore.getBarSpace()
  }

  getVisibleRange(): VisibleRange {
    return this._chartStore.getVisibleRange()
  }

  private _removeOrphanYAxes(): boolean {
    let changed = false
    this._drawPanes.forEach((pane) => {
      const paneId = pane.getId()
      if (paneId === PaneIdConstants.X_AXIS) {
        return
      }
      const usedYAxisIds = new Set<string>()
      const defaultYAxisId = pane.getDefaultYAxisId()
      if (isValid(defaultYAxisId)) {
        usedYAxisIds.add(defaultYAxisId)
      }
      this._chartStore.getIndicatorsByPaneId(paneId).forEach((indicator) => {
        usedYAxisIds.add(indicator.yAxisId)
      })
      pane.getYAxisComponents().forEach((yAxis) => {
        if (!usedYAxisIds.has(yAxis.id) && !pane.isManualYAxis(yAxis.id)) {
          changed = pane.removeYAxis(yAxis.id) || changed
        }
      })
    })
    return changed
  }

  private _createOrUseIndicatorYAxis(pane: DrawPane<YAxis>, yAxisId: string): boolean {
    let changed = false
    if (!pane.hasYAxisComponent(yAxisId)) {
      pane.createOrOverrideYAxis({
        ...this._chartStore.getLayoutOptions().yAxis,
        id: yAxisId
      })
      changed = true
    }
    if (pane.isManualYAxis(yAxisId)) {
      pane.setManualYAxis(yAxisId, false)
      changed = true
    }
    return changed
  }

  resetData(): void {
    this._chartStore.resetData()
  }

  getDataList(): KLineData[] {
    return this._chartStore.getDataList()
  }

  setDataLoader(dataLoader: DataLoader): void {
    this._resetYAxisAutoCalcTickFlag()
    this._chartStore.setDataLoader(dataLoader)
  }

  createIndicator(value: string | IndicatorCreate, isStack?: boolean): Nullable<string> {
    const indicator: IndicatorCreate = isString(value) ? { name: value } : { ...value }
    if (getIndicatorClass(indicator.name) === null) {
      logWarn('createIndicator', 'value', 'indicator not supported, you may need to use registerIndicator to add one!!!')
      return null
    }

    indicator.id ??= createId(`${indicator.name}_`)
    indicator.paneId ??= createId(PaneIdConstants.INDICATOR)
    const indicatorPane = this.getDrawPaneById(indicator.paneId)
    indicator.yAxisId ??= indicatorPane?.getDefaultYAxisId() ?? createId(Y_AXIS_ID_PREFIX)

    const result = this._chartStore.addIndicator(indicator as ExcludePickPartial<Indicator, 'id' | 'name' | 'paneId'>, isStack ?? false)
    if (result) {
      let shouldSort = false
      let pane = this.getDrawPaneById(indicator.paneId)
      if (!isValid(pane)) {
        pane = this._createPane(IndicatorPane, { ...this._chartStore.getLayoutOptions().pane, id: indicator.paneId })
        shouldSort = true
      }
      this._createOrUseIndicatorYAxis(pane, indicator.yAxisId)
      this._removeOrphanYAxes()
      this.layout({
        sort: shouldSort,
        measureHeight: true,
        measureWidth: true,
        update: true,
        buildYAxisTick: true,
        forceBuildYAxisTick: true
      })
      return indicator.id
    }
    return null
  }

  overrideIndicator(override: IndicatorOverride): boolean {
    const filterIndicators = this._chartStore.getIndicatorsByFilter(override)
    if (filterIndicators.length === 0) {
      return false
    }
    let updated = this._chartStore.overrideIndicator(override)

    filterIndicators.forEach((indicator) => {
      const pane = this.getDrawPaneById(indicator.paneId)
      if (isValid(pane)) {
        updated = this._createOrUseIndicatorYAxis(pane, indicator.yAxisId) || updated
      }
    })

    if (updated) {
      this._removeOrphanYAxes()
      this.layout({
        measureWidth: true,
        update: true,
        buildYAxisTick: true,
        forceBuildYAxisTick: true
      })
    }
    return updated
  }

  getIndicators(filter?: IndicatorFilter): Indicator[] {
    return this._chartStore.getIndicatorsByFilter(filter ?? {})
  }

  removeIndicator(filter?: IndicatorFilter): boolean {
    const removed = this._chartStore.removeIndicator(filter ?? {})
    if (removed) {
      this._removeOrphanYAxes()
      let panesChanged = false
      const removePaneIds: string[] = []
      this._drawPanes.forEach((pane) => {
        const paneId = pane.getId()
        if (paneId !== PaneIdConstants.X_AXIS && paneId !== PaneIdConstants.CANDLE) {
          const paneIndicators = this._chartStore.getIndicatorsByPaneId(paneId)
          if (paneIndicators.length === 0) {
            removePaneIds.push(paneId)
          }
        }
      })
      removePaneIds.forEach((paneId) => {
        const index = this._drawPanes.findIndex((pane) => pane.getId() === paneId)
        const pane = this._drawPanes[index]
        if (isValid(pane)) {
          this._drawPanes.splice(index, 1)
          pane.destroy()
          panesChanged = true
        }
      })
      this.layout({
        sort: panesChanged,
        measureHeight: panesChanged,
        measureWidth: true,
        update: true,
        buildYAxisTick: true,
        forceBuildYAxisTick: true
      })
    }
    return removed
  }

  createOverlay(value: string | OverlayCreate | Array<string | OverlayCreate>): Nullable<string> | Array<Nullable<string>> {
    const overlays: OverlayCreate[] = []
    const appointPaneFlags: boolean[] = []

    const build: (create: OverlayCreate) => void = (create) => {
      const overlay = { ...create }
      if (!isValid(overlay.paneId) || this.getDrawPaneById(overlay.paneId) === null) {
        overlay.paneId = PaneIdConstants.CANDLE
        appointPaneFlags.push(false)
      } else {
        appointPaneFlags.push(true)
      }
      overlays.push(overlay)
    }

    if (isString(value)) {
      build({ name: value })
    } else if (isArray<Array<string | OverlayCreate>>(value)) {
      ;(value as Array<string | OverlayCreate>).forEach((v) => {
        let overlay: Nullable<OverlayCreate> = null
        if (isString(v)) {
          overlay = { name: v }
        } else {
          overlay = v
        }
        build(overlay)
      })
    } else {
      build(value as OverlayCreate)
    }
    const ids = this._chartStore.addOverlays(overlays, appointPaneFlags)
    if (isArray(value)) {
      return ids
    }
    return ids[0]
  }

  getOverlays(filter?: OverlayFilter): Overlay[] {
    return this._chartStore.getOverlaysByFilter(filter ?? {})
  }

  overrideOverlay(override: OverlayOverride): boolean {
    return this._chartStore.overrideOverlay(override)
  }

  removeOverlay(filter?: OverlayFilter): boolean {
    return this._chartStore.removeOverlay(filter ?? {})
  }

  setPaneOptions(options: Partial<PaneOptions>): void {
    let shouldMeasureHeight = false
    let shouldLayout = false
    let shouldSort = false
    const validId = isValid(options.id)
    for (const currentPane of this._drawPanes) {
      const currentPaneId = currentPane.getId()
      if ((validId && options.id === currentPaneId) || !validId) {
        if (currentPaneId !== PaneIdConstants.X_AXIS) {
          const currentPaneOptions = currentPane.getOptions()
          const currentState = currentPaneOptions.state
          if (isNumber(options.height) && options.height > 0) {
            const minHeight = Math.max(options.minHeight ?? currentPaneOptions.minHeight, 0)
            const height = Math.max(minHeight, options.height)
            shouldLayout = true
            shouldMeasureHeight = true
            currentPane.setBounding({ height })
          }
          if (isValid(options.state)) {
            shouldLayout = true
            shouldMeasureHeight = true
            if (currentState === 'normal' && options.state !== 'normal') {
              currentPane.setOptions({ height: currentPane.getBounding().height })
            } else if (currentState !== 'normal' && options.state === 'normal' && !isNumber(options.height)) {
              currentPane.setBounding({
                height: Math.max(currentPaneOptions.minHeight, currentPaneOptions.height)
              })
            }
          }
        }
        if (isNumber(options.order)) {
          shouldLayout = true
          shouldSort = true
        }
        currentPane.setOptions(options)
        if (currentPaneId === options.id) {
          break
        }
      }
    }
    if (shouldLayout) {
      this.layout({
        sort: shouldSort,
        measureHeight: shouldMeasureHeight,
        measureWidth: true,
        update: true,
        buildYAxisTick: true,
        forceBuildYAxisTick: true
      })
    }
  }

  createYAxis(yAxis: YAxisOverride): Nullable<string> {
    const paneId = yAxis.paneId ?? PaneIdConstants.CANDLE
    const pane = this.getDrawPaneById(paneId)
    if (!isValid(pane) || paneId === PaneIdConstants.X_AXIS) {
      logWarn('createYAxis', 'paneId', 'pane does not exist or does not support yAxis!!!')
      return null
    }
    const id = yAxis.id ?? createId(Y_AXIS_ID_PREFIX)
    if (pane.hasYAxisComponent(id)) {
      return id
    }
    pane.createOrOverrideYAxis({ ...this._chartStore.getLayoutOptions().yAxis, ...yAxis, id, paneId })
    pane.setManualYAxis(id, true)
    this.layout({
      measureWidth: true,
      update: true,
      buildYAxisTick: true,
      forceBuildYAxisTick: true
    })
    return id
  }

  removeYAxis(filter: YAxisFilter): boolean {
    const { id, name } = filter
    if (!isValid(id) && !isValid(name)) {
      logWarn('removeYAxis', 'filter', 'id or name should not be empty!!!')
      return false
    }
    let removed = false
    for (const yAxis of this.getYAxes(filter)) {
      const pane = this.getDrawPaneById(yAxis.paneId)
      if (!isValid(pane)) {
        continue
      }
      if (pane.isDefaultYAxis(yAxis.id) && yAxis.paneId === PaneIdConstants.CANDLE) {
        continue
      }
      const indicators = this._chartStore.getIndicatorsByPaneId(yAxis.paneId)
      if (indicators.some((indicator) => indicator.yAxisId === yAxis.id)) {
        continue
      }
      removed = pane.removeYAxis(yAxis.id) || removed
    }
    if (removed) {
      this.layout({
        measureWidth: true,
        update: true,
        buildYAxisTick: true,
        forceBuildYAxisTick: true
      })
    }
    return removed
  }

  getYAxes(filter: YAxisFilter): YAxis[] {
    const { paneId, id } = filter
    const name = filter.name
    const match = (yAxis: YAxis): boolean => {
      if (isValid(id)) {
        return yAxis.id === id
      }
      return !isValid(name) || yAxis.name === name
    }
    let yAxes: YAxis[] = []
    if (isValid(paneId)) {
      yAxes = yAxes.concat(this.getDrawPaneById(paneId)?.getYAxisComponents().filter(match) ?? [])
    } else {
      this._drawPanes.forEach((pane) => {
        if (pane.getId() !== PaneIdConstants.X_AXIS) {
          yAxes = yAxes.concat(pane.getYAxisComponents().filter(match))
        }
      })
    }
    return yAxes
  }

  overrideYAxis(yAxis: YAxisOverride): void {
    const filterYAxes = this.getYAxes({ paneId: yAxis.paneId, id: yAxis.id })
    if (filterYAxes.length === 0) {
      return
    }

    filterYAxes.forEach((axis) => {
      this.getDrawPaneById(axis.paneId)?.createOrOverrideYAxis({ ...yAxis, id: axis.id })
    })
    this.layout({
      measureWidth: true,
      update: true,
      buildYAxisTick: true,
      forceBuildYAxisTick: true
    })
  }

  overrideXAxis(xAxis: XAxisOverride): void {
    this._xAxisPane.overrideXAxis(xAxis)
    this.layout({
      measureHeight: true,
      update: true,
      buildYAxisTick: true,
      forceBuildYAxisTick: true
    })
  }

  getPaneOptions(id?: string): Nullable<PaneOptions> | PaneOptions[] {
    if (isValid(id)) {
      const pane = this.getDrawPaneById(id)
      return pane?.getOptions() ?? null
    }
    return this._drawPanes.map((pane) => pane.getOptions())
  }

  setZoomEnabled(enabled: boolean): void {
    this._chartStore.setZoomEnabled(enabled)
  }

  isZoomEnabled(): boolean {
    return this._chartStore.isZoomEnabled()
  }

  setZoomAnchor(anchor: ZoomAnchorType | Partial<ZoomAnchor>): void {
    this._chartStore.setZoomAnchor(anchor)
  }

  getZoomAnchor(): ZoomAnchor {
    return this._chartStore.getZoomAnchor()
  }

  setScrollEnabled(enabled: boolean): void {
    this._chartStore.setScrollEnabled(enabled)
  }

  isScrollEnabled(): boolean {
    return this._chartStore.isScrollEnabled()
  }

  scrollByDistance(distance: number, animationDuration?: number): void {
    this._chartEvent.stopFlingScroll()
    const duration = isNumber(animationDuration) && animationDuration > 0 ? animationDuration : 0
    this._chartStore.startScroll()
    if (duration > 0) {
      const animation = new Animation({ duration })
      animation.doFrame((frameTime) => {
        const progressDistance = distance * (frameTime / duration)
        this._chartStore.scroll(progressDistance)
      })
      animation.start()
    } else {
      this._chartStore.scroll(distance)
    }
  }

  scrollToRealTime(animationDuration?: number): void {
    const { bar: barSpace } = this._chartStore.getBarSpace()
    const difBarCount = this._chartStore.getLastBarRightSideDiffBarCount() - this._chartStore.getInitialOffsetRightDistance() / barSpace
    const distance = difBarCount * barSpace
    this.scrollByDistance(distance, animationDuration)
  }

  scrollToDataIndex(dataIndex: number, animationDuration?: number): void {
    const distance = (this._chartStore.getLastBarRightSideDiffBarCount() + (this.getDataList().length - 1 - dataIndex)) * this._chartStore.getBarSpace().bar
    this.scrollByDistance(distance, animationDuration)
  }

  scrollToTimestamp(timestamp: number, animationDuration?: number): void {
    const dataIndex = binarySearchNearest(this.getDataList(), 'timestamp', timestamp)
    this.scrollToDataIndex(dataIndex, animationDuration)
  }

  zoomAtCoordinate(scale: number, coordinate?: Coordinate, animationDuration?: number): void {
    const duration = isNumber(animationDuration) && animationDuration > 0 ? animationDuration : 0
    const { bar: barSpace } = this._chartStore.getBarSpace()
    const scaleBarSpace = barSpace * scale
    const difSpace = scaleBarSpace - barSpace
    if (duration > 0) {
      let prevProgressBarSpace = 0
      const animation = new Animation({ duration })
      animation.doFrame((frameTime) => {
        const progressBarSpace = difSpace * (frameTime / duration)
        const scale = ((progressBarSpace - prevProgressBarSpace) / this._chartStore.getBarSpace().bar) * SCALE_MULTIPLIER
        this._chartStore.zoom(scale, coordinate ?? null, 'main')
        prevProgressBarSpace = progressBarSpace
      })
      animation.start()
    } else {
      this._chartStore.zoom((difSpace / barSpace) * SCALE_MULTIPLIER, coordinate ?? null, 'main')
    }
  }

  zoomAtDataIndex(scale: number, dataIndex: number, animationDuration?: number): void {
    const x = this._chartStore.dataIndexToCoordinate(dataIndex)
    this.zoomAtCoordinate(scale, { x, y: 0 }, animationDuration)
  }

  zoomAtTimestamp(scale: number, timestamp: number, animationDuration?: number): void {
    const dataIndex = binarySearchNearest(this.getDataList(), 'timestamp', timestamp)
    this.zoomAtDataIndex(scale, dataIndex, animationDuration)
  }

  convertToPixel(points: Partial<Point> | Array<Partial<Point>>, filter?: ConvertFilter): Partial<Coordinate> | Array<Partial<Coordinate>> {
    const { paneId = PaneIdConstants.CANDLE, yAxisId, absolute = false } = filter ?? {}
    let coordinates: Array<Partial<Coordinate>> = []
    if (paneId !== PaneIdConstants.X_AXIS) {
      const pane = this.getDrawPaneById(paneId)
      if (pane !== null) {
        const bounding = pane.getBounding()
        let ps: Array<Partial<Point>> = []
        ps = ps.concat(points)
        const xAxis = this._xAxisPane.getXAxisComponent()
        const yAxis = pane.getYAxisComponentById(yAxisId)
        coordinates = ps.map((point) => {
          const coordinate: Partial<Coordinate> = {}
          let dataIndex = point.dataIndex
          if (isNumber(point.timestamp)) {
            dataIndex = this._chartStore.timestampToDataIndex(point.timestamp)
          }
          if (isNumber(dataIndex)) {
            coordinate.x = xAxis.convertToPixel(dataIndex)
          }
          if (isNumber(point.value)) {
            const y = yAxis.convertToPixel(point.value)
            coordinate.y = absolute ? bounding.top + y : y
          }
          return coordinate
        })
      }
    }
    return isArray(points) ? coordinates : (coordinates[0] ?? {})
  }

  convertFromPixel(coordinates: Array<Partial<Coordinate>>, filter?: ConvertFilter): Partial<Point> | Array<Partial<Point>> {
    const { paneId = PaneIdConstants.CANDLE, yAxisId, absolute = false } = filter ?? {}
    let points: Array<Partial<Point>> = []
    if (paneId !== PaneIdConstants.X_AXIS) {
      const pane = this.getDrawPaneById(paneId)
      if (pane !== null) {
        const bounding = pane.getBounding()
        let cs: Array<Partial<Coordinate>> = []
        cs = cs.concat(coordinates)
        const xAxis = this._xAxisPane.getXAxisComponent()
        const yAxis = pane.getYAxisComponentById(yAxisId)
        points = cs.map((coordinate) => {
          const point: Partial<Point> = {}
          if (isNumber(coordinate.x)) {
            const dataIndex = xAxis.convertFromPixel(coordinate.x)
            point.dataIndex = dataIndex
            point.timestamp = this._chartStore.dataIndexToTimestamp(dataIndex) ?? undefined
          }
          if (isNumber(coordinate.y)) {
            const y = absolute ? coordinate.y - bounding.top : coordinate.y
            point.value = yAxis.convertFromPixel(y)
          }
          return point
        })
      }
    }
    return isArray(coordinates) ? points : (points[0] ?? {})
  }

  executeAction(type: ActionType, data: Nullable<Crosshair>): void {
    switch (type) {
      case 'onCrosshairChange': {
        let crosshair: Nullable<Crosshair> = null
        if (isValid(data)) {
          crosshair = { ...data }
          crosshair.paneId ??= PaneIdConstants.CANDLE
        }
        this._chartStore.setCrosshair(crosshair, { notExecuteAction: true })
        break
      }
      default: {
        break
      }
    }
  }

  subscribeAction(type: ActionType, callback: ActionCallback): void {
    this._chartStore.subscribeAction(type, callback)
  }

  unsubscribeAction(type: ActionType, callback?: ActionCallback): void {
    this._chartStore.unsubscribeAction(type, callback)
  }

  getConvertPictureUrl(includeOverlay?: boolean, type?: 'png' | 'jpeg' | 'bmp', backgroundColor?: string): string {
    const { width, height } = this._chartBounding
    const canvas = createDom('canvas', {
      width: `${width}px`,
      height: `${height}px`,
      boxSizing: 'border-box'
    })
    const ctx = canvas.getContext('2d')!
    const pixelRatio = getPixelRatio(canvas)
    canvas.width = width * pixelRatio
    canvas.height = height * pixelRatio
    ctx.scale(pixelRatio, pixelRatio)

    ctx.fillStyle = backgroundColor ?? '#FFFFFF'
    ctx.fillRect(0, 0, width, height)
    const overlayFlag = includeOverlay ?? false
    this._drawPanes.forEach((pane) => {
      const separatorPane = this._separatorPanes.get(pane)
      if (isValid(separatorPane)) {
        const separatorBounding = separatorPane.getBounding()
        ctx.drawImage(separatorPane.getImage(overlayFlag), separatorBounding.left, separatorBounding.top, separatorBounding.width, separatorBounding.height)
      }

      const bounding = pane.getBounding()
      ctx.drawImage(pane.getImage(overlayFlag), 0, bounding.top, width, bounding.height)
    })
    return canvas.toDataURL(`image/${type ?? 'jpeg'}`)
  }

  resize(): void {
    this._cacheChartBounding()
    this.layout({
      measureHeight: true,
      measureWidth: true,
      secondMeasureWidth: true,
      update: true,
      buildYAxisTick: true,
      forceBuildYAxisTick: true
    })
  }

  destroy(): void {
    if (this._resizeRequestAnimationId !== DEFAULT_REQUEST_ID) {
      cancelAnimationFrame(this._resizeRequestAnimationId)
      this._resizeRequestAnimationId = DEFAULT_REQUEST_ID
    }
    if (isValid(this._resizeObserver)) {
      this._resizeObserver.disconnect()
      this._resizeObserver = null
    } else {
      window.removeEventListener('resize', this._scheduleResize)
    }
    this._chartEvent.destroy()
    this._drawPanes.forEach((pane) => {
      pane.destroy()
    })
    this._drawPanes = []
    this._separatorPanes.clear()
    this._chartStore.destroy()
    this._container.removeChild(this._chartContainer)
  }
}
