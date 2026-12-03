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

import type Chart from './Chart'
import Animation from './common/Animation'
import type Coordinate from './common/Coordinate'
import type Crosshair from './common/Crosshair'
import EventHandlerImp, { type EventHandler, type MouseTouchEvent, TOUCH_MIN_RADIUS } from './common/EventHandler'
import type Nullable from './common/Nullable'
import { UpdateLevel } from './common/Updater'
import { isAppleOS } from './common/utils/platform'
import { isArray, isFunction, isValid } from './common/utils/typeChecks'

import type { AxisRange } from './component/Axis'
import type XAxis from './component/XAxis'
import type YAxisImp from './component/YAxis'
import { getHotkey, getSupportedHotkeys } from './extension/hotkey/index'
import type DrawPane from './pane/DrawPane'
import type Pane from './pane/Pane'
import { PaneIdConstants } from './pane/types'
import type XAxisPane from './pane/XAxisPane'
import { REAL_SEPARATOR_HEIGHT, WidgetNameConstants } from './widget/types'
import type Widget from './widget/Widget'
import type YAxisWidget from './widget/YAxisWidget'

interface EventTriggerWidgetInfo {
  pane: Nullable<Pane>
  widget: Nullable<Widget>
}

const FLING_DECAY = 0.975
const FLING_FRAME_DURATION = 1000 / 60
const FLING_MIN_FRAME_DISTANCE = 1

const hotkeyModifierAlias: Record<string, string> = {
  command: 'meta',
  cmd: 'meta',
  control: 'ctrl',
  option: 'alt',
  mod: isAppleOS() ? 'meta' : 'ctrl'
}

const hotkeyAlias: Record<string, string> = {
  '+': 'equal',
  plus: 'equal',
  add: 'equal',
  numpadadd: 'equal',
  '-': 'minus',
  subtract: 'minus',
  numpadsubtract: 'minus',
  esc: 'escape',
  del: 'delete',
  left: 'arrowleft',
  right: 'arrowright',
  up: 'arrowup',
  down: 'arrowdown'
}

const hotKeyModifierOrder = ['ctrl', 'alt', 'shift', 'meta']

export default class Event implements EventHandler {
  private readonly _chart: Chart
  private readonly _event: EventHandlerImp

  // 惯性滚动开始时间
  private _flingStartTime = performance.now()
  // 惯性滚动动画
  private _flingScrollAnimation: Nullable<Animation> = null
  // 开始滚动时坐标点
  private _startScrollCoordinate: Nullable<Coordinate> = null
  // Coordinate of the last applied drag step. Main pane dragging is applied incrementally from it,
  // so scrolls/zooms made by other inputs during the drag (wheel, API calls) are preserved and
  // dragging past a scroll limit never leaves a dead zone that has to be dragged back first.
  private _lastScrollCoordinate: Nullable<Coordinate> = null
  // 开始触摸时坐标
  private _touchCoordinate: Nullable<Coordinate> = null
  // 是否是取消了十字光标
  private _touchCancelCrosshair = false
  // 是否缩放过
  private _touchZoomed = false
  // 用来记录捏合缩放的尺寸
  private _pinchScale = 1

  private _mouseDownWidget: Nullable<Widget> = null
  private _touchDownWidget: Nullable<Widget> = null

  private readonly _prevYAxisRanges = new Map<YAxisImp, Nullable<AxisRange>>()

  private _xAxisStartScaleCoordinate: Nullable<Coordinate> = null
  private _xAxisStartScaleDistance = 0
  private _xAxisScale = 1

  private _yAxisStartScaleDistance = 0

  private _mouseMoveTriggerWidgetInfo: EventTriggerWidgetInfo = { pane: null, widget: null }

  private readonly _boundKeyBoardDownEvent: (event: KeyboardEvent) => void = (event: KeyboardEvent) => {
    const target = event.target as Nullable<HTMLElement>
    const tagName = target?.tagName.toLowerCase()
    if (tagName === 'input' || tagName === 'textarea' || target?.isContentEditable === true) {
      return
    }
    const { enabled, exclude } = this._chart.getHotKey()
    if (!enabled) {
      return
    }
    const eventKeys: string[] = []
    if (event.ctrlKey) {
      eventKeys.push('ctrl')
    }
    if (event.altKey) {
      eventKeys.push('alt')
    }
    if (event.shiftKey) {
      eventKeys.push('shift')
    }
    if (event.metaKey) {
      eventKeys.push('meta')
    }
    const eventCode = event.code.trim().toLowerCase()
    if (/^key[a-z]$/.test(eventCode)) {
      eventKeys.push(eventCode.slice(3))
    } else if (/^digit[0-9]$/.test(eventCode)) {
      eventKeys.push(eventCode.slice(5))
    } else {
      eventKeys.push(hotkeyAlias[eventCode] ?? eventCode)
    }
    const key = eventKeys.join('+')
    const names = getSupportedHotkeys()
    for (let i = names.length - 1; i >= 0; i--) {
      const name = names[i]
      const hotkey = getHotkey(name)
      if (!exclude.includes(name) && isValid(hotkey)) {
        const hotkeyKeys = isArray<string>(hotkey.keys) ? hotkey.keys : [hotkey.keys]
        const match = hotkeyKeys.some((hotkeyKey) => {
          const modifiers: string[] = []
          let normalKey = ''
          hotkeyKey
            .replace(/\+\+$/, '+Plus')
            .replace(/\+=$/, '+Equal')
            .split('+')
            .forEach((part) => {
              const hotkeyPart = hotkeyModifierAlias[part.trim().toLowerCase()] ?? part
              const hotkeyPartValue = hotkeyPart.trim().toLowerCase()
              let value = ''
              if (/^key[a-z]$/.test(hotkeyPartValue)) {
                value = hotkeyPartValue.slice(3)
              } else if (/^digit[0-9]$/.test(hotkeyPartValue)) {
                value = hotkeyPartValue.slice(5)
              } else {
                value = hotkeyAlias[hotkeyPartValue] ?? hotkeyPartValue
              }
              if (hotKeyModifierOrder.includes(value)) {
                if (!modifiers.includes(value)) {
                  modifiers.push(value)
                }
              } else if (value.length > 0) {
                normalKey = value
              }
            })
          modifiers.sort((a, b) => hotKeyModifierOrder.indexOf(a) - hotKeyModifierOrder.indexOf(b))
          return [...modifiers, normalKey].filter((key) => key.length > 0).join('+') === key
        })
        if (match) {
          const params = { chart: this._chart, event, key, hotkey }
          if (!isFunction(hotkey.check) || hotkey.check(params)) {
            if (hotkey.preventDefault ?? true) {
              event.preventDefault()
            }
            if (hotkey.stopPropagation ?? false) {
              event.stopPropagation()
            }
            hotkey.action(params)
            return
          }
        }
      }
    }
  }

  constructor(container: HTMLElement, chart: Chart) {
    this._chart = chart
    this._event = new EventHandlerImp(container, this, {
      treatVertDragAsPageScroll: () => false,
      treatHorzDragAsPageScroll: () => false
    })
    document.addEventListener('keydown', this._boundKeyBoardDownEvent)
  }

  private _getYAxisByWidget(widget: Widget<DrawPane<YAxisImp>>): YAxisImp {
    if (widget.getName() === WidgetNameConstants.Y_AXIS) {
      return (widget as unknown as YAxisWidget).getAxisComponent() as unknown as YAxisImp
    }
    return widget.getPane().getYAxisComponentById() as unknown as YAxisImp
  }

  private _getYAxisScaleTargetByWidget(widget: Widget<DrawPane<YAxisImp>>): YAxisImp {
    const yAxis = this._getYAxisByWidget(widget)
    const pane = widget.getPane()
    if (pane.isManualYAxis(yAxis.id)) {
      return pane.getYAxisComponentById() as unknown as YAxisImp
    }
    return yAxis
  }

  private _syncYAxisValueRange(yAxis: YAxisImp, sourceRange: AxisRange): void {
    const baseRange = yAxis.getRange()
    const { from, to } = sourceRange
    const realFrom = yAxis.valueToRealValue(from, { range: baseRange })
    const realTo = yAxis.valueToRealValue(to, { range: baseRange })
    const displayFrom = yAxis.realValueToDisplayValue(realFrom, { range: baseRange })
    const displayTo = yAxis.realValueToDisplayValue(realTo, { range: baseRange })
    yAxis.setRange({
      from,
      to,
      range: to - from,
      realFrom,
      realTo,
      realRange: realTo - realFrom,
      displayFrom,
      displayTo,
      displayRange: displayTo - displayFrom
    })
  }

  private _syncManualYAxesValueRange(widget: Widget<DrawPane<YAxisImp>>, sourceYAxis: YAxisImp): void {
    const sourceRange = sourceYAxis.getRange()
    widget
      .getPane()
      .getYAxisComponents()
      .forEach((axis) => {
        const yAxis = axis as YAxisImp
        if (yAxis !== sourceYAxis && widget.getPane().isManualYAxis(yAxis.id)) {
          this._syncYAxisValueRange(yAxis, sourceRange)
        }
      })
  }

  private _resetYAxisAndManualYAxes(widget: Widget<DrawPane<YAxisImp>>, sourceYAxis: YAxisImp): void {
    sourceYAxis.setAutoCalcTickFlag(true)
    widget
      .getPane()
      .getYAxisComponents()
      .forEach((axis) => {
        const yAxis = axis as YAxisImp
        if (widget.getPane().isManualYAxis(yAxis.id)) {
          yAxis.setAutoCalcTickFlag(true)
        }
      })
    this._chart.layout({
      measureWidth: true,
      update: true,
      buildYAxisTick: true
    })
  }

  pinchStartEvent(): boolean {
    this._touchZoomed = true
    this._pinchScale = 1
    return true
  }

  pinchEvent(e: MouseTouchEvent, scale = 1): boolean {
    const { pane, widget } = this._findWidgetByEvent(e)
    if (pane?.getId() !== PaneIdConstants.X_AXIS && widget?.getName() === WidgetNameConstants.MAIN) {
      const event = this._makeWidgetEvent(e, widget)
      const zoomScale = (scale - this._pinchScale) * 5
      this._pinchScale = scale
      this._chart.getChartStore().zoom(zoomScale, { x: event.x, y: event.y }, 'main')
      return true
    }
    return false
  }

  mouseWheelHortEvent(_: MouseTouchEvent, distance = 0): boolean {
    const store = this._chart.getChartStore()
    store.startScroll()
    store.scroll(distance)
    return true
  }

  mouseWheelVertEvent(e: MouseTouchEvent, scale = 0): boolean {
    const { widget } = this._findWidgetByEvent(e)
    const event = this._makeWidgetEvent(e, widget)
    const name = widget?.getName()
    if (name === WidgetNameConstants.MAIN) {
      this._chart.getChartStore().zoom(scale, { x: event.x, y: event.y }, 'main')
      return true
    }
    if (name === WidgetNameConstants.Y_AXIS) {
      const yAxisWidget = widget as Widget<DrawPane<YAxisImp>>
      const yAxis = this._getYAxisByWidget(yAxisWidget)
      if (yAxis.scrollZoomEnabled) {
        const scaleFactor = 1 + scale * 0.05
        const targetYAxis = this._getYAxisScaleTargetByWidget(yAxisWidget)
        this._zoomYAxis(targetYAxis, scaleFactor)
        this._syncManualYAxesValueRange(yAxisWidget, targetYAxis)
        return true
      }
    }
    return false
  }

  mouseDownEvent(e: MouseTouchEvent): boolean {
    const { widget } = this._findWidgetByEvent(e)
    this._mouseDownWidget = widget
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.SEPARATOR: {
          return widget.dispatchEvent('mouseDownEvent', event)
        }
        case WidgetNameConstants.MAIN: {
          // Dispatch event first to allow overlays (e.g., continuous drawing) to consume it
          const consumed = widget.dispatchEvent('mouseDownEvent', event)
          // Only start scrolling if the event was not consumed by an overlay
          if (!consumed) {
            this._startScrollCoordinate = { x: event.x, y: event.y }
            this._lastScrollCoordinate = { x: event.x, y: event.y }
          }
          return consumed
        }
        case WidgetNameConstants.X_AXIS: {
          return this._processXAxisScrollStartEvent(widget, event)
        }
        case WidgetNameConstants.Y_AXIS: {
          return this._processYAxisScaleStartEvent(widget as Widget<DrawPane<YAxisImp>>, event)
        }
      }
    }
    return false
  }

  mouseMoveEvent(e: MouseTouchEvent): boolean {
    const { pane, widget } = this._findWidgetByEvent(e)
    const event = this._makeWidgetEvent(e, widget)
    if (this._mouseMoveTriggerWidgetInfo.pane?.getId() !== pane?.getId() || this._mouseMoveTriggerWidgetInfo.widget?.getName() !== widget?.getName()) {
      widget?.dispatchEvent('mouseEnterEvent', event)
      this._mouseMoveTriggerWidgetInfo.widget?.dispatchEvent('mouseLeaveEvent', event)
      this._mouseMoveTriggerWidgetInfo = { pane, widget }
    }
    if (widget !== null) {
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.MAIN: {
          const consumed = widget.dispatchEvent('mouseMoveEvent', event)
          let crosshair: Crosshair | undefined = { x: event.x, y: event.y, paneId: pane?.getId() }
          if (consumed) {
            if (widget.getForceCursor() !== 'pointer') {
              crosshair = undefined
            }
            widget.setCursor('pointer')
          } else {
            widget.setCursor('crosshair')
          }
          this._chart.getChartStore().setCrosshair(crosshair)
          return consumed
        }
        case WidgetNameConstants.SEPARATOR:
        case WidgetNameConstants.X_AXIS:
        case WidgetNameConstants.Y_AXIS: {
          const consumed = widget.dispatchEvent('mouseMoveEvent', event)
          this._chart.getChartStore().setCrosshair()
          return consumed
        }
      }
    }
    return false
  }

  pressedMouseMoveEvent(e: MouseTouchEvent): boolean {
    const downWidget = this._mouseDownWidget
    if (downWidget === null) {
      return false
    }
    if (downWidget.getName() === WidgetNameConstants.SEPARATOR) {
      return downWidget.dispatchEvent('pressedMouseMoveEvent', e)
    }
    // Keep the pressed drag bound to the widget where it started until release, so dragging
    // past a pane or axis boundary keeps panning or scaling instead of stopping or jumping.
    switch (downWidget.getName()) {
      case WidgetNameConstants.X_AXIS: {
        return this._processXAxisScrollingEvent(downWidget as Widget<DrawPane<XAxis>>, this._makeWidgetEvent(e, downWidget))
      }
      case WidgetNameConstants.Y_AXIS: {
        if (this._chart.getDrawPaneById(downWidget.getPane().getId()) === null) {
          return false
        }
        return this._processYAxisScalingEvent(downWidget as Widget<DrawPane<YAxisImp>>, this._makeWidgetEvent(e, downWidget))
      }
      case WidgetNameConstants.MAIN: {
        if (this._chart.getDrawPaneById(downWidget.getPane().getId()) === null) {
          return false
        }
        const event = this._makeWidgetEvent(e, downWidget)
        let crosshair: Crosshair | undefined
        const consumed = downWidget.dispatchEvent('pressedMouseMoveEvent', event)
        if (!consumed) {
          this._processMainScrollingEvent(downWidget as Widget<DrawPane<YAxisImp>>, event)
        } else {
          // Explicitly update overlay when event was consumed (e.g., continuous drawing)
          this._chart.updatePane(UpdateLevel.Overlay)
        }
        if (!consumed) {
          const { pane: hoveredPane, widget: hoveredWidget } = this._findWidgetByEvent(e)
          if (hoveredWidget !== null && hoveredWidget.getName() === WidgetNameConstants.MAIN) {
            const hoveredEvent = this._makeWidgetEvent(e, hoveredWidget)
            crosshair = { x: hoveredEvent.x, y: hoveredEvent.y, paneId: hoveredPane?.getId() }
          }
        } else if (downWidget.getForceCursor() === 'pointer') {
          const { width, height } = downWidget.getBounding()
          if (event.x >= 0 && event.x <= width && event.y >= 0 && event.y <= height) {
            crosshair = { x: event.x, y: event.y, paneId: downWidget.getPane().getId() }
          }
        }
        this._chart.getChartStore().setCrosshair(crosshair, { forceInvalidate: true })
        return consumed
      }
    }
    return false
  }

  mouseUpEvent(e: MouseTouchEvent): boolean {
    const widget = this._mouseDownWidget ?? this._findWidgetByEvent(e).widget
    let consumed = false
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.MAIN:
        case WidgetNameConstants.SEPARATOR:
        case WidgetNameConstants.X_AXIS:
        case WidgetNameConstants.Y_AXIS: {
          consumed = widget.dispatchEvent('mouseUpEvent', event)
          break
        }
      }
      if (consumed) {
        this._chart.updatePane(UpdateLevel.Overlay)
      }
    }
    this._mouseDownWidget = null
    this._startScrollCoordinate = null
    this._lastScrollCoordinate = null
    this._prevYAxisRanges.clear()
    this._xAxisStartScaleCoordinate = null
    this._xAxisStartScaleDistance = 0
    this._xAxisScale = 1
    this._yAxisStartScaleDistance = 0
    return consumed
  }

  mouseClickEvent(e: MouseTouchEvent): boolean {
    const { widget } = this._findWidgetByEvent(e)
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      return widget.dispatchEvent('mouseClickEvent', event)
    }
    return false
  }

  mouseRightClickEvent(e: MouseTouchEvent): boolean {
    const { widget } = this._findWidgetByEvent(e)
    let consumed = false
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.MAIN:
        case WidgetNameConstants.X_AXIS:
        case WidgetNameConstants.Y_AXIS: {
          consumed = widget.dispatchEvent('mouseRightClickEvent', event)
          break
        }
      }
      if (consumed) {
        this._chart.updatePane(UpdateLevel.Overlay)
      }
    }
    return false
  }

  mouseDoubleClickEvent(e: MouseTouchEvent): boolean {
    const { widget } = this._findWidgetByEvent(e)
    if (widget !== null) {
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.MAIN: {
          const event = this._makeWidgetEvent(e, widget)
          return widget.dispatchEvent('mouseDoubleClickEvent', event)
        }
        case WidgetNameConstants.Y_AXIS: {
          const yAxisWidget = widget as Widget<DrawPane<YAxisImp>>
          const yAxis = this._getYAxisByWidget(yAxisWidget)
          const targetYAxis = this._getYAxisScaleTargetByWidget(yAxisWidget)
          if (!targetYAxis.getAutoCalcTickFlag() || !yAxis.getAutoCalcTickFlag()) {
            this._resetYAxisAndManualYAxes(yAxisWidget, targetYAxis)
            return true
          }
          break
        }
      }
    }
    return false
  }

  mouseLeaveEvent(e: MouseTouchEvent): boolean {
    const widget = this._mouseMoveTriggerWidgetInfo.widget
    if (widget !== null) {
      widget.dispatchEvent('mouseLeaveEvent', this._makeWidgetEvent(e, widget))
      this._mouseMoveTriggerWidgetInfo = { pane: null, widget: null }
    }
    this._chart.getChartStore().setCrosshair()
    return true
  }

  touchStartEvent(e: MouseTouchEvent): boolean {
    const { pane, widget } = this._findWidgetByEvent(e)
    this._touchDownWidget = widget
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      event.preventDefault?.()
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.MAIN: {
          const chartStore = this._chart.getChartStore()
          if (widget.dispatchEvent('mouseDownEvent', event)) {
            this._touchCancelCrosshair = true
            this._touchCoordinate = null
            chartStore.setCrosshair(undefined, { notInvalidate: true })
            this._chart.updatePane(UpdateLevel.Overlay)
            return true
          }
          this.stopFlingScroll()
          this._flingStartTime = performance.now()

          this._startScrollCoordinate = { x: event.x, y: event.y }
          this._lastScrollCoordinate = { x: event.x, y: event.y }
          this._touchZoomed = false
          if (this._touchCoordinate !== null) {
            const xDif = event.x - this._touchCoordinate.x
            const yDif = event.y - this._touchCoordinate.y
            const radius = Math.sqrt(xDif * xDif + yDif * yDif)
            if (radius < TOUCH_MIN_RADIUS) {
              this._touchCoordinate = { x: event.x, y: event.y }
              chartStore.setCrosshair({ x: event.x, y: event.y, paneId: pane?.getId() })
            } else {
              this._touchCoordinate = null
              this._touchCancelCrosshair = true
              chartStore.setCrosshair()
            }
          }
          return true
        }
        case WidgetNameConstants.X_AXIS: {
          return this._processXAxisScrollStartEvent(widget, event)
        }
        case WidgetNameConstants.Y_AXIS: {
          return this._processYAxisScaleStartEvent(widget as Widget<DrawPane<YAxisImp>>, event)
        }
      }
    }
    return false
  }

  touchMoveEvent(e: MouseTouchEvent): boolean {
    const widget = this._touchDownWidget ?? this._findWidgetByEvent(e).widget
    if (widget !== null) {
      const pane = widget.getPane()
      const event = this._makeWidgetEvent(e, widget)
      const name = widget.getName()
      const chartStore = this._chart.getChartStore()
      switch (name) {
        case WidgetNameConstants.MAIN: {
          if (this._chart.getDrawPaneById(pane.getId()) === null) {
            return false
          }
          if (widget.dispatchEvent('pressedMouseMoveEvent', event)) {
            event.preventDefault?.()
            chartStore.setCrosshair(undefined, { notInvalidate: true })
            this._chart.updatePane(UpdateLevel.Overlay)
            return true
          }
          if (this._touchCoordinate !== null) {
            event.preventDefault?.()
            const { pane: hoveredPane, widget: hoveredWidget } = this._findWidgetByEvent(e)
            if (hoveredWidget !== null && hoveredWidget.getName() === WidgetNameConstants.MAIN) {
              const hoveredEvent = this._makeWidgetEvent(e, hoveredWidget)
              chartStore.setCrosshair({ x: hoveredEvent.x, y: hoveredEvent.y, paneId: hoveredPane?.getId() })
            }
          } else {
            this._processMainScrollingEvent(widget as Widget<DrawPane<YAxisImp>>, event)
          }
          return true
        }
        case WidgetNameConstants.X_AXIS: {
          event.preventDefault?.()
          return this._processXAxisScrollingEvent(widget as Widget<DrawPane<XAxis>>, event)
        }
        case WidgetNameConstants.Y_AXIS: {
          if (this._chart.getDrawPaneById(pane.getId()) === null) {
            return false
          }
          return this._processYAxisScalingEvent(widget as Widget<DrawPane<YAxisImp>>, event)
        }
      }
    }
    return false
  }

  touchEndEvent(e: MouseTouchEvent): boolean {
    const widget = this._touchDownWidget ?? this._findWidgetByEvent(e).widget
    let handled = false
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      const name = widget.getName()
      switch (name) {
        case WidgetNameConstants.MAIN: {
          widget.dispatchEvent('mouseUpEvent', event)
          if (this._startScrollCoordinate !== null) {
            const time = performance.now() - this._flingStartTime
            const distance = event.x - this._startScrollCoordinate.x
            const initialFrameDistance = (distance / (time > 0 ? time : 1)) * 20
            if (time < 200 && Math.abs(initialFrameDistance) > FLING_MIN_FRAME_DISTANCE) {
              const store = this._chart.getChartStore()
              const duration = (Math.log(FLING_MIN_FRAME_DISTANCE / Math.abs(initialFrameDistance)) / Math.log(FLING_DECAY)) * FLING_FRAME_DURATION
              const animation = new Animation({ duration }).doFrame((frameTime) => {
                const frameCount = frameTime / FLING_FRAME_DURATION
                const progressDistance = (initialFrameDistance * (1 - FLING_DECAY ** frameCount)) / (1 - FLING_DECAY)
                store.scroll(progressDistance)
                if (frameTime >= duration && this._flingScrollAnimation === animation) {
                  this._flingScrollAnimation = null
                }
              })
              store.startScroll()
              this._flingScrollAnimation = animation
              animation.start()
            }
          }
          handled = true
          break
        }
        case WidgetNameConstants.X_AXIS:
        case WidgetNameConstants.Y_AXIS: {
          const consumed = widget.dispatchEvent('mouseUpEvent', event)
          if (consumed) {
            this._chart.updatePane(UpdateLevel.Overlay)
          }
          break
        }
      }
    }
    this._touchDownWidget = null
    this._startScrollCoordinate = null
    this._lastScrollCoordinate = null
    this._prevYAxisRanges.clear()
    this._xAxisStartScaleCoordinate = null
    this._xAxisStartScaleDistance = 0
    this._xAxisScale = 1
    this._yAxisStartScaleDistance = 0
    return handled
  }

  touchCancelEvent(e: MouseTouchEvent): boolean {
    const widget = this._touchDownWidget ?? this._findWidgetByEvent(e).widget
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      // notify the widget the gesture is over, same as a touch end
      widget.dispatchEvent('mouseUpEvent', event)
    }
    this._touchDownWidget = null
    this._startScrollCoordinate = null
    this._lastScrollCoordinate = null
    this._prevYAxisRanges.clear()
    this._xAxisStartScaleCoordinate = null
    this._xAxisStartScaleDistance = 0
    this._xAxisScale = 1
    this._yAxisStartScaleDistance = 0
    this._touchCoordinate = null
    this._touchCancelCrosshair = false
    this._touchZoomed = false
    this._chart.getChartStore().setCrosshair()
    return true
  }

  tapEvent(e: MouseTouchEvent): boolean {
    const { pane, widget } = this._findWidgetByEvent(e)
    let consumed = false
    if (widget !== null) {
      const event = this._makeWidgetEvent(e, widget)
      const result = widget.dispatchEvent('mouseClickEvent', event)
      if (widget.getName() === WidgetNameConstants.MAIN) {
        const event = this._makeWidgetEvent(e, widget)
        const chartStore = this._chart.getChartStore()
        if (result) {
          this._touchCancelCrosshair = true
          this._touchCoordinate = null
          chartStore.setCrosshair(undefined, { notInvalidate: true })
          consumed = true
        } else {
          if (!this._touchCancelCrosshair && !this._touchZoomed) {
            this._touchCoordinate = { x: event.x, y: event.y }
            chartStore.setCrosshair({ x: event.x, y: event.y, paneId: pane?.getId() }, { notInvalidate: true })
            consumed = true
          }
          this._touchCancelCrosshair = false
        }
      }
      if (consumed || result) {
        this._chart.updatePane(UpdateLevel.Overlay)
      }
    }
    return consumed
  }

  doubleTapEvent(e: MouseTouchEvent): boolean {
    return this.mouseDoubleClickEvent(e)
  }

  longTapEvent(e: MouseTouchEvent): boolean {
    const { pane, widget } = this._findWidgetByEvent(e)
    if (widget !== null && widget.getName() === WidgetNameConstants.MAIN) {
      const event = this._makeWidgetEvent(e, widget)
      this._touchCoordinate = { x: event.x, y: event.y }
      this._chart.getChartStore().setCrosshair({ x: event.x, y: event.y, paneId: pane?.getId() })
      return true
    }
    return false
  }

  private _processMainScrollingEvent(widget: Widget<DrawPane<YAxisImp>>, event: MouseTouchEvent): void {
    const last = this._lastScrollCoordinate
    if (last === null) {
      return
    }
    const dx = event.x - last.x
    const dy = event.y - last.y
    this._lastScrollCoordinate = { x: event.x, y: event.y }

    // Manually scaled y axes follow the vertical drag, shifted from their current range.
    const yAxes = widget.getPane().getYAxisComponents()
    const widgetHeight = widget.getBounding().height
    let manualYAxisMoved = false
    for (const item of yAxes) {
      const yAxis = item as YAxisImp
      if (!yAxis.getAutoCalcTickFlag() && yAxis.scrollZoomEnabled) {
        event.preventDefault?.()
        if (dy !== 0 && widgetHeight > 0) {
          const currentRange = yAxis.getRange()
          const { from, to, range } = currentRange
          const distance = yAxis.reverse ? -dy : dy
          const difRange = range * (distance / widgetHeight)
          const newFrom = from + difRange
          const newTo = to + difRange
          const newRealFrom = yAxis.valueToRealValue(newFrom, { range: currentRange })
          const newRealTo = yAxis.valueToRealValue(newTo, { range: currentRange })
          const newDisplayFrom = yAxis.realValueToDisplayValue(newRealFrom, { range: currentRange })
          const newDisplayTo = yAxis.realValueToDisplayValue(newRealTo, { range: currentRange })
          yAxis.setRange({
            from: newFrom,
            to: newTo,
            range: newTo - newFrom,
            realFrom: newRealFrom,
            realTo: newRealTo,
            realRange: newRealTo - newRealFrom,
            displayFrom: newDisplayFrom,
            displayTo: newDisplayTo,
            displayRange: newDisplayTo - newDisplayFrom
          })
          manualYAxisMoved = true
        }
      }
    }

    const store = this._chart.getChartStore()
    if (dx !== 0) {
      store.startScroll()
      store.scroll(dx)
    } else if (manualYAxisMoved) {
      // A purely vertical step only moved manual y axes; redraw them.
      this._chart.layout({ measureWidth: true, update: true, buildYAxisTick: true })
    }
  }

  private _processXAxisScrollStartEvent(widget: Widget, event: MouseTouchEvent): boolean {
    const consumed = widget.dispatchEvent('mouseDownEvent', event)
    if (consumed) {
      this._chart.updatePane(UpdateLevel.Overlay)
    }
    this._xAxisStartScaleCoordinate = { x: event.x, y: event.y }
    this._xAxisStartScaleDistance = event.pageX
    return consumed
  }

  private _processXAxisScrollingEvent(widget: Widget<DrawPane<XAxis>>, event: MouseTouchEvent): boolean {
    const consumed = widget.dispatchEvent('pressedMouseMoveEvent', event)
    if (!consumed) {
      const xAxis = (widget.getPane() as unknown as XAxisPane).getXAxisComponent()
      if (xAxis.scrollZoomEnabled && this._xAxisStartScaleDistance !== 0) {
        const scale = this._xAxisStartScaleDistance / event.pageX
        if (Number.isFinite(scale)) {
          const zoomScale = (scale - this._xAxisScale) * 10
          this._xAxisScale = scale
          this._chart.getChartStore().zoom(zoomScale, this._xAxisStartScaleCoordinate, 'xAxis')
        }
      }
    } else {
      this._chart.updatePane(UpdateLevel.Overlay)
    }
    return consumed
  }

  private _processYAxisScaleStartEvent(widget: Widget<DrawPane<YAxisImp>>, event: MouseTouchEvent): boolean {
    const consumed = widget.dispatchEvent('mouseDownEvent', event)
    if (consumed) {
      this._chart.updatePane(UpdateLevel.Overlay)
    }
    const yAxis = this._getYAxisScaleTargetByWidget(widget)
    const range = yAxis.getRange()
    this._prevYAxisRanges.set(yAxis, { ...range })
    this._yAxisStartScaleDistance = event.pageY
    return consumed
  }

  private _processYAxisScalingEvent(widget: Widget<DrawPane<YAxisImp>>, event: MouseTouchEvent): boolean {
    const consumed = widget.dispatchEvent('pressedMouseMoveEvent', event)
    if (!consumed) {
      const yAxis = this._getYAxisByWidget(widget)
      const targetYAxis = this._getYAxisScaleTargetByWidget(widget)
      const prevYAxisRange = this._prevYAxisRanges.get(targetYAxis)
      if (isValid(prevYAxisRange) && yAxis.scrollZoomEnabled && this._yAxisStartScaleDistance !== 0) {
        event.preventDefault?.()
        const scaleFactor = event.pageY / this._yAxisStartScaleDistance
        this._zoomYAxis(targetYAxis, scaleFactor, prevYAxisRange)
        this._syncManualYAxesValueRange(widget, targetYAxis)
      }
    } else {
      this._chart.updatePane(UpdateLevel.Overlay)
    }
    return consumed
  }

  private _zoomYAxis(yAxis: YAxisImp, scaleFactor: number, baseRange?: AxisRange): void {
    const prevYAxisRange = baseRange ?? yAxis.getRange()
    const { from, to, range } = prevYAxisRange
    const newRange = range * scaleFactor
    const difRange = (newRange - range) / 2
    const newFrom = from - difRange
    const newTo = to + difRange
    const newRealFrom = yAxis.valueToRealValue(newFrom, { range: prevYAxisRange })
    const newRealTo = yAxis.valueToRealValue(newTo, { range: prevYAxisRange })
    const newDisplayFrom = yAxis.realValueToDisplayValue(newRealFrom, { range: prevYAxisRange })
    const newDisplayTo = yAxis.realValueToDisplayValue(newRealTo, { range: prevYAxisRange })
    yAxis.setRange({
      from: newFrom,
      to: newTo,
      range: newRange,
      realFrom: newRealFrom,
      realTo: newRealTo,
      realRange: newRealTo - newRealFrom,
      displayFrom: newDisplayFrom,
      displayTo: newDisplayTo,
      displayRange: newDisplayTo - newDisplayFrom
    })
    this._chart.layout({
      measureWidth: true,
      update: true,
      buildYAxisTick: true
    })
  }

  private _findWidgetByEvent(event: MouseTouchEvent): EventTriggerWidgetInfo {
    const { x, y } = event
    const separatorPanes = this._chart.getSeparatorPanes()
    const separatorSize = this._chart.getStyles().separator.size
    for (const items of separatorPanes) {
      const pane = items[1]
      const bounding = pane.getBounding()
      const top = bounding.top - Math.round((REAL_SEPARATOR_HEIGHT - separatorSize) / 2)
      if (x >= bounding.left && x <= bounding.left + bounding.width && y >= top && y <= top + REAL_SEPARATOR_HEIGHT) {
        return { pane, widget: pane.getWidget() }
      }
    }

    const drawPanes = this._chart.getDrawPanes()

    let pane: Nullable<DrawPane> = null
    for (const p of drawPanes) {
      const bounding = p.getBounding()
      if (x >= bounding.left && x <= bounding.left + bounding.width && y >= bounding.top && y <= bounding.top + bounding.height) {
        pane = p
        break
      }
    }
    let widget: Nullable<Widget> = null
    if (pane !== null) {
      if (!isValid(widget)) {
        const mainWidget = pane.getMainWidget()
        const mainBounding = mainWidget.getBounding()
        if (x >= mainBounding.left && x <= mainBounding.left + mainBounding.width && y >= mainBounding.top && y <= mainBounding.top + mainBounding.height) {
          widget = mainWidget
        }
      }
      if (!isValid(widget)) {
        for (const yAxisWidget of pane.getYAxisWidgets()) {
          const yAxisBounding = yAxisWidget.getBounding()
          if (x >= yAxisBounding.left && x <= yAxisBounding.left + yAxisBounding.width && y >= yAxisBounding.top && y <= yAxisBounding.top + yAxisBounding.height) {
            widget = yAxisWidget
            break
          }
        }
      }
    }
    return { pane, widget }
  }

  private _makeWidgetEvent(event: MouseTouchEvent, widget: Nullable<Widget>): MouseTouchEvent {
    const bounding = widget?.getBounding() ?? null
    return {
      ...event,
      x: event.x - (bounding?.left ?? 0),
      y: event.y - (bounding?.top ?? 0)
    }
  }

  stopFlingScroll(): void {
    this._flingScrollAnimation?.cancel()
    this._flingScrollAnimation = null
  }

  destroy(): void {
    this.stopFlingScroll()
    document.removeEventListener('keydown', this._boundKeyBoardDownEvent)
    this._event.destroy()
  }
}
