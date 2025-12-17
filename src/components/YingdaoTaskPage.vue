<template>
  <!-- 背景装饰 (几何图形) -->
  <div class="bg-circle c1"></div>
  <div class="bg-circle c2"></div>
  <div class="container">
    <!-- 第一排: 标题区 -->
    <header>
      <div class="header-left">
        <h1>
          <span>🤖</span> 计划任务执行看板
        </h1>
        <div class="subtitle">Scheduled Task Observability & Resource Analysis</div>
      </div>
    </header>

    <!-- 第二排: KPI 指标卡 (新布局) -->
    <div class="kpi-row">
      <!-- 1. 总体集群利用率 (AVG LOAD) -->
      <div class="kpi-card">
        <div class="icon-box" style="color: var(--accent-orange);">⚡</div>
        <div class="kpi-info">
          <span class="label">总体集群利用率 | AVG LOAD</span>
          <span class="value" id="overallUtilizationValue">0.0%</span>
        </div>
      </div>

      <!-- 2. 总任务记录数 (TOTAL TASKS) -->
      <div class="kpi-card kpi-card-extended">
        <div class="kpi-card-left">
          <div class="icon-box" style="color: var(--accent-purple);">🔢</div>
          <div class="kpi-info">
            <span class="label">总任务记录数 | TOTAL TASKS</span>
            <span class="value" id="totalTasksValue">0</span>
          </div>
        </div>
        <div class="kpi-divider"></div>
        <div class="kpi-card-right">
          <div class="stats-column">
            <div class="stats-group success-group">
              <div class="stat-item">
                <span class="stat-label">成功</span>
                <span class="stat-value success" id="successCountValue">0</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">成功率</span>
                <span class="stat-value success" id="successRateValue">0%</span>
              </div>
            </div>
            <div class="stats-divider"></div>
            <div class="stats-group failure-group">
              <div class="stat-item">
                <span class="stat-label">失败</span>
                <span class="stat-value failure" id="failureCountValue">0</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">失败率</span>
                <span class="stat-value failure" id="failureRateValue">0%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. 最大并发负载 (PEAK LOAD) -->
      <div class="kpi-card">
        <div class="icon-box" style="color: var(--accent-blue);">🔥</div>
        <div class="kpi-info">
          <span class="label">最大并发负载 | PEAK LOAD</span>
          <span class="value" id="maxLoadValue">0 Tasks</span>
        </div>
      </div>
    </div>

    <!-- 第三排: 核心内容区 (左右卡片高度一致) -->
    <div class="main-content-grid">
      <!-- 左侧区域: 统一的甘特图容器 (包含两个 Grid) -->
      <div class="chart-section">
        <!-- 查询区域 -->
        <div class="search-section">
          <el-form :inline="true" :model="searchForm">
            <el-form-item label="触发时间-起">
              <el-date-picker
                v-model="searchForm.triggerTimeBegin"
                type="datetime"
                placeholder="选择开始时间"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 220px"
              />
            </el-form-item>
            <el-form-item label="触发时间-止">
              <el-date-picker
                v-model="searchForm.triggerTimeEnd"
                type="datetime"
                placeholder="选择结束时间"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 220px"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" class="search-btn" @click="handleSearch" :loading="loading">查询</el-button>
              <el-button class="reset-btn" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>
        </div>

        <!-- 1. 活跃任务甘特图 Header -->
        <div class="section-header" style="border-color: var(--accent-purple);">
          <div class="section-title">任务执行详情 (活跃任务)</div>
          <div class="section-sub">TASK EXECUTION TIMELINE & SERVER LOAD</div>
        </div>

        <!-- 图表区域：加载中显示 loading，无数据时显示空状态 -->
        <div
          class="chart-body"
          v-loading="loading"
          element-loading-text="甘特图数据加载中..."
          element-loading-background="rgba(255, 255, 255, 0.65)"
        >
          <div id="masterChart" style="width: 100%; flex-grow: 1; min-height: 700px;"></div>
          <div v-if="!loading && tasks.length === 0" class="chart-empty-overlay">
            <el-empty description="暂无数据，请调整时间范围后点击“查询”" />
          </div>
        </div>

        <!-- 2. 空闲时间甘特图 Header (作为视觉分隔) -->
        <div class="section-header" style="border-color: var(--idle-color); margin-top: 10px;">
          <div class="section-title">空闲时间段分析 (待调度窗口)</div>
          <div class="section-sub">IDLE TIME SLOTS & SCHEDULING WINDOWS (Displayed Below)</div>
        </div>
      </div>

      <!-- 右侧区域: 任务详情卡片 (Task Details Sidebar) -->
      <div class="details-sidebar">
        <div class="sidebar-title">⚡ 任务详情 | Task Details</div>
        <div id="taskDetailsContent">
          <div class="placeholder">
            点击左侧甘特图中的任务块查看详情。
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import { getYingdaoJobList, type YingdaoJobItem } from '../utils/yingdaoApi'

// CSS变量颜色常量
const ACCENT_PURPLE = '#9B5DE5'
const ACCENT_BLUE = '#00BBF9'
const IDLE_COLOR = '#4CAF50'

// 查询表单
const searchForm = ref({
  triggerTimeBegin: '',
  triggerTimeEnd: ''
})

const loading = ref(false)
let masterChart: echarts.ECharts | null = null

// 任务数据
const tasks = ref<YingdaoJobItem[]>([])
const servers = ref<string[]>([])
const serverTaskMap = ref<Map<string, YingdaoJobItem[]>>(new Map())

// 初始化默认时间（今天8:00到此刻）
const initDefaultTime = () => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0, 0)

  searchForm.value.triggerTimeBegin = formatDateTime(today)
  searchForm.value.triggerTimeEnd = formatDateTime(now)
}

// 格式化日期时间
const formatDateTime = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 解析日期时间字符串为时间戳
const parseDateTime = (dateStr: string): number => {
  // 处理 "yyyy-MM-dd HH:mm:ss" 格式
  if (dateStr.includes(' ')) {
    return new Date(dateStr.replace(' ', 'T')).getTime()
  }
  return new Date(dateStr).getTime()
}

// 查询数据
const handleSearch = async () => {
  if (!searchForm.value.triggerTimeBegin || !searchForm.value.triggerTimeEnd) {
    ElMessage.warning('请选择开始时间和结束时间')
    return
  }

  loading.value = true
  try {
    const allTasks: YingdaoJobItem[] = []
    let cursorId: number | undefined = undefined
    let hasMore = true

    // 分页获取所有数据
    while (hasMore) {
      const response = await getYingdaoJobList({
        triggerTimeBegin: searchForm.value.triggerTimeBegin,
        triggerTimeEnd: searchForm.value.triggerTimeEnd,
        cursorDirection: 'next',
        size: 100,
        cursorId: cursorId
      })

      if (response.data && response.data.dataList) {
        allTasks.push(...response.data.dataList)
        hasMore = response.data.hasData
        cursorId = response.data.nextId
      } else {
        hasMore = false
      }
    }

    tasks.value = allTasks
    processTaskData()
    renderChart()
    updateKPI()
  } catch (error) {
    console.error('查询失败:', error)
    ElMessage.error('查询失败: ' + (error instanceof Error ? error.message : String(error)))
  } finally {
    loading.value = false
  }
}

// 重置查询
const handleReset = () => {
  initDefaultTime()
  // 重置KPI显示
  const overallUtilizationEl = document.getElementById('overallUtilizationValue')
  const totalTasksEl = document.getElementById('totalTasksValue')
  const maxLoadEl = document.getElementById('maxLoadValue')
  const successCountEl = document.getElementById('successCountValue')
  const successRateEl = document.getElementById('successRateValue')
  const failureCountEl = document.getElementById('failureCountValue')
  const failureRateEl = document.getElementById('failureRateValue')

  if (overallUtilizationEl) overallUtilizationEl.innerText = '0.0%'
  if (totalTasksEl) totalTasksEl.innerText = '0'
  if (maxLoadEl) maxLoadEl.innerText = '0 Tasks'
  if (successCountEl) successCountEl.innerText = '0'
  if (successRateEl) successRateEl.innerText = '0%'
  if (failureCountEl) failureCountEl.innerText = '0'
  if (failureRateEl) failureRateEl.innerText = '0%'

  // 重置图表和任务数据
  tasks.value = []
  servers.value = []
  serverTaskMap.value = new Map()

  // 清空详情面板
  const detailPanel = document.getElementById('taskDetailsContent')
  if (detailPanel) {
    detailPanel.innerHTML = `
      <div class="placeholder">
        点击左侧甘特图中的任务块查看详情。
      </div>
    `
  }

  // 销毁旧图表
  if (masterChart) {
    masterChart.dispose()
    masterChart = null
  }
}

// 处理任务数据
const processTaskData = () => {
  // 按机器人分组，过滤Unknown
  const serverMap = new Map<string, YingdaoJobItem[]>()

  tasks.value.forEach(task => {
    const serverKey = task.robotClientName || task.robotClientUuid || 'Unknown'
    // 过滤掉Unknown服务器
    if (serverKey !== 'Unknown') {
      if (!serverMap.has(serverKey)) {
        serverMap.set(serverKey, [])
      }
      serverMap.get(serverKey)!.push(task)
    }
  })

  // 转换为数组并排序
  servers.value = Array.from(serverMap.keys()).sort()
  serverTaskMap.value = serverMap
}

// 计算服务器使用率
const calculateServerUtilization = () => {
  const serverUtilizations = new Map<string, { utilization: number, idle: number, tasks: number }>()

  const timeRange = parseDateTime(searchForm.value.triggerTimeEnd) - parseDateTime(searchForm.value.triggerTimeBegin)

  servers.value.forEach(server => {
    const serverTasks = serverTaskMap.value.get(server) || []
    let totalTaskTime = 0

    serverTasks.forEach(task => {
      if (task.startTime && task.endTime) {
        const start = parseDateTime(task.startTime)
        const end = parseDateTime(task.endTime)
        totalTaskTime += (end - start)
      } else if (task.startTime) {
        // 如果只有开始时间，估算执行时间为1分钟
        totalTaskTime += 60 * 1000
      } else if (task.triggerTime) {
        // 如果只有触发时间，估算执行时间为1分钟
        totalTaskTime += 60 * 1000
      }
    })

    const utilization = timeRange > 0 ? (totalTaskTime / timeRange) * 100 : 0
    const idle = 100 - utilization

    serverUtilizations.set(server, {
      utilization: Math.max(0, Math.min(100, utilization)),
      idle: Math.max(0, Math.min(100, idle)),
      tasks: serverTasks.length
    })
  })

  return serverUtilizations
}

// 更新KPI指标
const updateKPI = () => {
  const totalTasks = tasks.value.length
  
  // 计算总体利用率（基于任务执行时间）
  let totalTaskDuration = 0
  const timeRange = parseDateTime(searchForm.value.triggerTimeEnd) - parseDateTime(searchForm.value.triggerTimeBegin)
  
  tasks.value.forEach(task => {
    if (task.startTime && task.endTime) {
      const start = parseDateTime(task.startTime)
      const end = parseDateTime(task.endTime)
      totalTaskDuration += (end - start)
    } else if (task.triggerTime) {
      // 如果没有结束时间，使用触发时间作为估算
      totalTaskDuration += 60000 // 默认1分钟
    }
  })

  const overallUtilization = servers.value.length > 0 
    ? (totalTaskDuration / (servers.value.length * timeRange)) * 100 
    : 0

  // 计算最大并发负载
  const timeSlots: Record<number, number> = {}
  const step = 5 * 60000 // 5分钟步长
  const minTime = parseDateTime(searchForm.value.triggerTimeBegin)
  const maxTime = parseDateTime(searchForm.value.triggerTimeEnd)

  for (let t = minTime; t <= maxTime; t += step) {
    timeSlots[t] = 0
  }

  tasks.value.forEach(task => {
    if (task.startTime && task.endTime) {
      const start = parseDateTime(task.startTime)
      const end = parseDateTime(task.endTime)
      const slotStart = Math.ceil(start / step) * step
      const slotEnd = Math.floor(end / step) * step
      
      for (let t = slotStart; t <= slotEnd; t += step) {
        if (timeSlots[t] !== undefined) {
          timeSlots[t]++
        }
      }
    }
  })

  const maxConcurrency = Math.max(0, ...Object.values(timeSlots))

  // 计算成功/失败统计
  const successTasks = tasks.value.filter(task => task.status === 'finish').length
  const failureTasks = tasks.value.filter(task => task.status === 'error' || task.status === 'stopped').length
  const successRate = totalTasks > 0 ? (successTasks / totalTasks) * 100 : 0
  const failureRate = totalTasks > 0 ? (failureTasks / totalTasks) * 100 : 0

  // 更新DOM
  const overallUtilizationEl = document.getElementById('overallUtilizationValue')
  const totalTasksEl = document.getElementById('totalTasksValue')
  const maxLoadEl = document.getElementById('maxLoadValue')
  const successCountEl = document.getElementById('successCountValue')
  const successRateEl = document.getElementById('successRateValue')
  const failureCountEl = document.getElementById('failureCountValue')
  const failureRateEl = document.getElementById('failureRateValue')

  if (overallUtilizationEl) {
    overallUtilizationEl.innerText = `${overallUtilization.toFixed(1)}%`
  }
  if (totalTasksEl) {
    totalTasksEl.innerText = String(totalTasks)
  }
  if (maxLoadEl) {
    maxLoadEl.innerText = `${maxConcurrency} Tasks`
  }
  if (successCountEl) {
    successCountEl.innerText = String(successTasks)
  }
  if (successRateEl) {
    successRateEl.innerText = `${successRate.toFixed(1)}%`
  }
  if (failureCountEl) {
    failureCountEl.innerText = String(failureTasks)
  }
  if (failureRateEl) {
    failureRateEl.innerText = `${failureRate.toFixed(1)}%`
  }
}

// 计算空闲时间段
const calculateIdleTime = () => {
  const idleTasks: Array<{
    serverIndex: number
    startTime: number
    endTime: number
    type: string
  }> = []

  const minTime = parseDateTime(searchForm.value.triggerTimeBegin)
  const maxTime = parseDateTime(searchForm.value.triggerTimeEnd)

  servers.value.forEach((server, serverIndex) => {
    const serverTasks = serverTaskMap.value.get(server) || []
    const sortedTasks = [...serverTasks].sort((a, b) => {
      const timeA = a.startTime ? parseDateTime(a.startTime) : parseDateTime(a.triggerTime)
      const timeB = b.startTime ? parseDateTime(b.startTime) : parseDateTime(b.triggerTime)
      return timeA - timeB
    })

    let currentTime = minTime

    sortedTasks.forEach(task => {
      const taskStart = task.startTime ? parseDateTime(task.startTime) : parseDateTime(task.triggerTime)
      const taskEnd = task.endTime ? parseDateTime(task.endTime) : taskStart + 60000

      if (taskStart > currentTime) {
        idleTasks.push({
          serverIndex,
          startTime: currentTime,
          endTime: taskStart,
          type: 'Idle'
        })
      }

      currentTime = Math.max(currentTime, taskEnd)
    })

    if (currentTime < maxTime) {
      idleTasks.push({
        serverIndex,
        startTime: currentTime,
        endTime: maxTime,
        type: 'Idle'
      })
    }
  })

  return idleTasks
}

// 渲染甘特图
const renderGanttItem = (params: any, api: any) => {
  try {
    const categoryIndex = api.value(0)
    const startTimeValue = api.value(1)
    const endTimeValue = api.value(2)
    const dataType = api.value(4)

    if (typeof startTimeValue !== 'number' || typeof endTimeValue !== 'number' || startTimeValue >= endTimeValue) {
      return { type: 'group' }
    }

    const startCoord = api.coord([startTimeValue, categoryIndex])
    const endCoord = api.coord([endTimeValue, categoryIndex])

    if (!startCoord || !endCoord) return { type: 'group' }

    const heightArray = api.size([0, 1])
    const x = Math.min(startCoord[0], endCoord[0])
    let width = Math.abs(endCoord[0] - startCoord[0])
    width = Math.max(width, 2)

    const barHeight = heightArray[1] * 0.5
    const borderRadius = 4
    const yCenter = startCoord[1]

    let color = ACCENT_BLUE
    if (dataType === 'Idle') {
      color = IDLE_COLOR
    } else {
      // 从任务数据中获取实际状态颜色（使用淡颜色）
      const taskIndex = params.data?.dataIndex ?? params.dataIndex
      if (taskIndex !== undefined && tasks.value[taskIndex]) {
        const task = tasks.value[taskIndex]
        color = getStatusColor(task.status)
      } else if (typeof dataType === 'string' && dataType !== 'Idle') {
        // 如果dataType是状态字符串，直接使用
        color = getStatusColor(dataType)
      } else {
        color = ACCENT_PURPLE
      }
    }

    const rectShape = echarts.graphic.clipRectByRect({
      x,
      y: yCenter - barHeight / 2,
      width,
      height: barHeight
    }, {
      x: params.coordSys.x,
      y: params.coordSys.y,
      width: params.coordSys.width,
      height: params.coordSys.height
    })

    return rectShape ? {
      type: 'rect',
      shape: rectShape,
      style: api.style({
        fill: color,
        opacity: dataType === 'Idle' ? 0.2 : 0.95,
        shadowBlur: dataType === 'Idle' ? 0 : 5,
        shadowColor: 'rgba(0, 0, 0, 0.2)',
        r: borderRadius
      }),
      zlevel: dataType === 'Idle' ? 0 : 1
    } : { type: 'group' }
  } catch (e) {
    console.error('Gantt render error:', e)
    return { type: 'group' }
  }
}

// 初始化空图表
// 渲染图表
const renderChart = async () => {
  await nextTick()

  const chartElement = document.getElementById('masterChart')
  if (!chartElement) return

  if (masterChart) {
    masterChart.dispose()
  }

  masterChart = echarts.init(chartElement)

  // 如果没有数据，显示空状态
  if (tasks.value.length === 0) {
    const now = new Date()
    const today8AM = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0, 0)

    const option = {
      title: {
        text: '暂无任务数据\n请点击上方"查询"按钮加载数据',
        left: 'center',
        top: 'center',
        textStyle: {
          color: '#94A3B8',
          fontSize: 16,
          fontWeight: 'normal',
          lineHeight: 24
        }
      },
      tooltip: {
        show: false
      },
      grid: [
        {
          top: 70,
          left: 75,
          right: 30,
          bottom: 40,
          height: '40%',
          containLabel: true
        },
        {
          top: '55%',
          left: 75,
          right: 30,
          bottom: 40,
          height: '40%',
          containLabel: true
        }
      ],
      xAxis: [
        {
          type: 'time',
          min: today8AM.getTime(),
          max: now.getTime(),
          gridIndex: 0,
          axisLine: { show: true, lineStyle: { color: '#D1D5DB' } },
          axisTick: { show: false },
          splitLine: { show: true, lineStyle: { color: '#F1F5F9', type: 'dashed' } },
          axisLabel: { show: false }
        },
        {
          type: 'time',
          min: today8AM.getTime(),
          max: now.getTime(),
          gridIndex: 1,
          axisLine: { show: true, lineStyle: { color: '#D1D5DB' } },
          axisTick: { show: false },
          splitLine: { show: true, lineStyle: { color: '#F1F5F9', type: 'dashed' } },
          axisLabel: { color: '#94A3B8', formatter: '{HH}:{mm}' }
        }
      ],
      yAxis: [
        {
          type: 'category',
          data: ['暂无数据'],
          gridIndex: 0,
          position: 'left',
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: '#2C3E50',
            fontWeight: 'bold'
          },
          splitLine: { show: false }
        },
        {
          type: 'category',
          data: ['暂无数据'],
          gridIndex: 1,
          position: 'left',
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: '#2C3E50',
            fontWeight: 'bold'
          },
          splitLine: { show: false }
        }
      ],
      series: []
    }

    masterChart.setOption(option)
    return
  }

  const minTime = parseDateTime(searchForm.value.triggerTimeBegin)
  const maxTime = parseDateTime(searchForm.value.triggerTimeEnd)

  // 准备活跃任务数据
  const activeTaskSeriesData: any[] = []
  tasks.value.forEach((task, index) => {
    const serverKey = task.robotClientName || task.robotClientUuid || 'Unknown'
    const serverIndex = servers.value.indexOf(serverKey)

    if (serverIndex >= 0) {
      const startTime = task.startTime ? parseDateTime(task.startTime) : parseDateTime(task.triggerTime)
      const endTime = task.endTime ? parseDateTime(task.endTime) : startTime + 60000

      activeTaskSeriesData.push({
        name: task.taskName,
        value: [serverIndex, startTime, endTime, endTime - startTime, task.status || 'running'],
        dataIndex: index
      })
    }
  })

  // 准备空闲时间数据
  const idleData = calculateIdleTime()
  const idleTaskSeriesData = idleData.map(item => ({
    name: `${servers.value[item.serverIndex]} 空闲`,
    value: [item.serverIndex, item.startTime, item.endTime, item.endTime - item.startTime, 'Idle']
  }))

  // 配置选项
  const option = {
    tooltip: {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#F0F7FF',
      textStyle: { color: '#2C3E50' },
      padding: [10, 15],
      formatter: (params: any) => {
        if (!params.value || params.value.length < 3) return params.name

        const serverName = servers.value[params.value[0]] || 'Unknown'
        const dataType = params.value[4]
        const duration = params.value[2] - params.value[1]
        const durationMinutes = isFinite(duration) ? (duration / 60000).toFixed(0) : 'N/A'

        // 获取实际颜色（与甘特图一致）
        let actualColor = params.color
        if (dataType !== 'Idle') {
          const taskIndex = params.dataIndex
          if (taskIndex !== undefined && tasks.value[taskIndex]) {
            const task = tasks.value[taskIndex]
            actualColor = getStatusColor(task.status)
          } else if (typeof dataType === 'string' && dataType !== 'Idle') {
            actualColor = getStatusColor(dataType)
          }
        }

        if (dataType === 'Idle') {
          return `
            <div style="text-align: left;">
              <span style="color:${IDLE_COLOR}; font-size: 1.5em; opacity: 0.5;">■</span> <b>空闲时间段</b><br/>
              <span style="color:#94A3B8">服务器:</span> ${serverName}<br/>
              <span style="color:#94A3B8">持续时间:</span> ${durationMinutes} 分钟
              <hr style="margin: 5px 0; border-top: 1px solid #eee;">
              <span style="font-size: 12px; color: ${IDLE_COLOR}; font-weight: bold;">可用于新任务调度!</span>
            </div>
          `
        }

        const task = tasks.value[params.dataIndex]
        if (!task) return params.name

        return `
          <div style="text-align: left;">
            <span style="color:${actualColor}; font-size: 1.5em;">■</span> <b>${task.taskName}</b><br/>
            <span style="color:#94A3B8">服务器:</span> ${serverName}<br/>
            <span style="color:#94A3B8">状态:</span> ${getStatusText(task.status)}<br/>
            <span style="color:#94A3B8">持续时间:</span> ${durationMinutes} 分钟<br/>
            <span style="color:#94A3B8">触发时间:</span> ${task.triggerTime}
          </div>
        `
      }
    },
    grid: [
      {
        top: 70,
        left: 75,
        right: 30,
        bottom: 40,
        height: '40%',
        containLabel: true
      },
      {
        top: '55%',
        left: 75,
        right: 30,
        bottom: 40,
        height: '40%',
        containLabel: true
      }
    ],
    xAxis: [
      {
        type: 'time',
        min: minTime,
        max: maxTime,
        gridIndex: 0,
        axisLine: { show: true, lineStyle: { color: '#D1D5DB' } },
        axisTick: { show: false },
        splitLine: { show: true, lineStyle: { color: '#F1F5F9', type: 'dashed' } },
        axisLabel: { show: false }
      },
      {
        type: 'time',
        min: minTime,
        max: maxTime,
        gridIndex: 1,
        axisLine: { show: true, lineStyle: { color: '#D1D5DB' } },
        axisTick: { show: false },
        splitLine: { show: true, lineStyle: { color: '#F1F5F9', type: 'dashed' } },
        axisLabel: { color: '#94A3B8', formatter: '{HH}:{mm}' }
      }
    ],
    yAxis: [
      {
        type: 'category',
        data: servers.value,
        gridIndex: 0,
        position: 'left',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#2C3E50',
          fontWeight: 'bold',
          formatter: (serverName: string) => {
            const utilizations = calculateServerUtilization()
            const serverData = utilizations.get(serverName)
            if (serverData) {
              return `${serverName}\n使用率: ${serverData.utilization.toFixed(1)}%`
            }
            return serverName
          }
        },
        splitLine: { show: false }
      },
      {
        type: 'category',
        data: servers.value,
        gridIndex: 1,
        position: 'left',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#2C3E50',
          fontWeight: 'bold',
          formatter: (serverName: string) => {
            const utilizations = calculateServerUtilization()
            const serverData = utilizations.get(serverName)
            if (serverData) {
              return `${serverName}\n空闲率: ${serverData.idle.toFixed(1)}%`
            }
            return serverName
          }
        },
        splitLine: { show: false }
      }
    ],
    dataZoom: [
      {
        id: 'dataZoomX',
        type: 'slider',
        xAxisIndex: [0, 1],
        filterMode: 'weakFilter',
        height: 25,
        bottom: 5,
        realtime: false,
        throttle: 200,
        zoomOnMouseWheel: 'none',
        borderColor: 'transparent',
        backgroundColor: '#F1F5F9',
        fillerColor: 'rgba(155, 93, 229, 0.2)',
        handleStyle: { color: ACCENT_PURPLE, shadowBlur: 6 }
      },
      {
        id: 'dataZoomY',
        type: 'slider',
        yAxisIndex: [0, 1],
        filterMode: 'weakFilter',
        width: 25,
        left: 0,
        start: 0,
        end: Math.min(100, (5 / servers.value.length) * 100),
        realtime: false,
        throttle: 200,
        zoomOnMouseWheel: 'none',
        borderColor: 'transparent',
        backgroundColor: '#F1F5F9',
        fillerColor: 'rgba(155, 93, 229, 0.2)',
        handleStyle: { color: ACCENT_PURPLE, shadowBlur: 6 }
      }
    ],
    series: [
      {
        name: 'Active Tasks',
        type: 'custom',
        animation: false,
        emphasis: {
          itemStyle: { opacity: 1, shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.3)' }
        },
        zlevel: 1,
        clip: true,
        renderItem: renderGanttItem,
        encode: { x: [1, 2], y: 0 },
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: activeTaskSeriesData
      },
      {
        name: 'Idle Time',
        type: 'custom',
        animation: false,
        emphasis: {
          itemStyle: { opacity: 0.4, shadowBlur: 10, shadowColor: 'rgba(76, 175, 80, 0.5)' }
        },
        zlevel: 0,
        clip: true,
        renderItem: renderGanttItem,
        encode: { x: [1, 2], y: 0 },
        xAxisIndex: 1,
        yAxisIndex: 1,
        data: idleTaskSeriesData
      }
    ]
  }

  masterChart.setOption(option)

  // 点击事件
  masterChart.on('click', (params: any) => {
    if (params.seriesType === 'custom' && params.dataIndex !== undefined) {
      const task = tasks.value[params.dataIndex]
      if (task && params.value[4] !== 'Idle') {
        updateDetailPanel(task)
      } else if (params.seriesName === 'Idle Time') {
        const detailPanel = document.getElementById('taskDetailsContent')
        if (detailPanel) {
          const serverName = servers.value[params.value[0]]
          const formatDateTime = (ms: number) => {
            const date = new Date(ms)
            const year = date.getFullYear()
            const month = String(date.getMonth() + 1).padStart(2, '0')
            const day = String(date.getDate()).padStart(2, '0')
            const hours = String(date.getHours()).padStart(2, '0')
            const minutes = String(date.getMinutes()).padStart(2, '0')
            const seconds = String(date.getSeconds()).padStart(2, '0')
            return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
          }
          const duration = params.value[2] - params.value[1]
          const durationMinutes = isFinite(duration) ? (duration / 60000).toFixed(1) : 'N/A'
          
          detailPanel.innerHTML = `
            <div class="detail-item">
              <span class="label">空闲时间段</span>
              <span class="value" style="color: ${IDLE_COLOR}; font-weight: bold;">✅ 可用于新任务调度</span>
            </div>
            <div class="detail-item">
              <span class="label">服务器</span>
              <span class="value small">${serverName}</span>
            </div>
            <div class="detail-item">
              <span class="label">开始时间</span>
              <span class="value small" style="color: var(--accent-orange);">${formatDateTime(params.value[1])}</span>
            </div>
            <div class="detail-item">
              <span class="label">结束时间</span>
              <span class="value small" style="color: var(--accent-orange);">${formatDateTime(params.value[2])}</span>
            </div>
            <div class="detail-item">
              <span class="label">持续时间</span>
              <span class="value small">${durationMinutes} 分钟</span>
            </div>
          `
        }
      }
    }
  })
}

// 更新详情面板
const updateDetailPanel = (task: YingdaoJobItem) => {
  const detailPanel = document.getElementById('taskDetailsContent')
  if (!detailPanel) return

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '-'
    const date = new Date(timeStr.replace(' ', 'T'))
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
  }

  const startTime = task.startTime ? formatTime(task.startTime) : formatTime(task.triggerTime)
  const endTime = task.endTime ? formatTime(task.endTime) : '-'
  
  let durationMinutes = '-'
  if (task.startTime && task.endTime) {
    const duration = parseDateTime(task.endTime) - parseDateTime(task.startTime)
    durationMinutes = (duration / 60000).toFixed(1)
  }

  detailPanel.innerHTML = `
    <div class="detail-item">
      <span class="label">任务名称</span>
      <span class="value">${task.taskName}</span>
    </div>
    <div class="detail-item">
      <span class="label">所属机器人</span>
      <span class="value small">${task.robotClientName || task.robotClientUuid || 'Unknown'}</span>
    </div>
    <div class="detail-item">
      <span class="label">应用名称</span>
      <span class="value small">${task.robotName}</span>
    </div>
    <div class="detail-item">
      <span class="label">状态</span>
      <span class="value small" style="color: ${getStatusColor(task.status)};">${getStatusText(task.status)}</span>
    </div>
    <div class="detail-item" style="display: flex; justify-content: space-between;">
      <div>
        <span class="label">触发时间</span>
        <span class="value small" style="color: var(--accent-orange);">${formatTime(task.triggerTime)}</span>
      </div>
      <div>
        <span class="label">开始时间</span>
        <span class="value small" style="color: var(--accent-orange);">${startTime}</span>
      </div>
    </div>
    <div class="detail-item">
      <span class="label">结束时间</span>
      <span class="value small" style="color: var(--accent-orange);">${endTime}</span>
    </div>
    <div class="detail-item">
      <span class="label">持续时间</span>
      <span class="value small">${durationMinutes} 分钟</span>
    </div>
    ${task.remark ? `
    <div class="detail-item">
      <span class="label">备注</span>
      <span class="value small" style="color: #f56c6c;">${task.remark}</span>
    </div>
    ` : ''}
  `
}

// 获取状态颜色 (使用淡颜色，但finish使用深颜色)
const getStatusColor = (status: string): string => {
  const statusMap: Record<string, string> = {
    'created': '#FFF3CD',      // 淡黄色
    'waiting': '#DBEAFE',      // 淡蓝色
    'running': '#DDD6FE',      // 淡紫色
    'finish': '#9B5DE5',       // 深紫色（完成状态）
    'stopping': '#FED7AA',     // 淡橙色
    'stopped': '#F3F4F6',      // 淡灰色
    'error': '#FECACA',        // 淡红色
    'skipped': '#F9FAFB',      // 更淡的灰色
    'cancel': '#FDE2E2'        // 淡粉红色
  }
  return statusMap[status] || '#F3F4F6'
}

// 获取状态文本
const getStatusText = (status: string): string => {
  const statusMap: Record<string, string> = {
    'created': '已创建',
    'waiting': '等待调度',
    'running': '运行中',
    'finish': '完成',
    'stopping': '停止中',
    'stopped': '已停止',
    'error': '异常',
    'skipped': '已跳过',
    'cancel': '已取消'
  }
  return statusMap[status] || status
}

// 响应式处理
const handleResize = () => {
  if (masterChart) {
    masterChart.resize()
  }
}

onMounted(async () => {
  initDefaultTime()
  window.addEventListener('resize', handleResize)
  // 页面加载时自动查询数据
  await handleSearch()
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (masterChart) {
    masterChart.dispose()
  }
})
</script>

<style>
    /* --- 1. 基础配色与字体 (遵循浅蓝、低饱和度、活力点缀原则) --- */
    :root {
        --bg-color: #F0F7FF;    /* 浅蓝背景 (清爽感) */
        --card-bg: #FFFFFF;     /* 白色卡片 */
        --text-primary: #2C3E50;    /* 深色主字 */
        --text-secondary: #94A3B8; /* 浅灰辅助字 */
        --accent-purple: #9B5DE5;   /* 任务区块主色 (参考图片中的紫色) */
        --accent-orange: #FE9000;   /* 亮橙 (利用率色/警示色) */
        --accent-blue: #00BBF9;     /* 次要任务色/点缀色 */
        --idle-color: #4CAF50;  /* 绿色 */
        --radius-lg: 16px;      /* 适中的圆角 */
        --shadow: 0 10px 30px rgba(148, 163, 184, 0.15); /* 轻量阴影 */
    }
    body {
        font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
        background-color: var(--bg-color);
        margin: 0;
        padding: 40px;
        color: var(--text-primary);
        position: relative;
        overflow-x: hidden;
        min-height: 100vh;
    }
    /* --- 2. 背景装饰元素 (简约几何图形) */
    .bg-circle {
        position: absolute;
        border-radius: 50%;
        z-index: 0;
        opacity: 0.6;
        pointer-events: none;
    }
    .c1 { width: 300px; height: 300px; background: #E0EAFF; top: -100px; right: -50px; }
    .c2 { width: 150px; height: 150px; background: #FFF4E6; bottom: 50px; left: -50px; }

    /* --- 3. 布局与排版 --- */
    .container {
        max-width: 1600px;
        margin: 0 auto;
        padding: 40px;
        position: relative;
        z-index: 1;
    }
    /* 标题区 (第一排) */
    header {
        margin-bottom: 20px; /* 标题与 KPI 之间的间距 */
        text-align: left;
    }
    h1 {
        font-size: 32px;
        margin: 0;
        font-weight: 800;
        letter-spacing: -1px;
        color: var(--text-primary);
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: left;
    }
    .subtitle {
        font-size: 14px;
        color: var(--text-secondary);
        font-weight: 600;
        letter-spacing: 1px;
        margin-top: 5px;
        text-transform: uppercase;
        text-align: left;
    }
    /* 查询区域 */
    .search-section {
        background: var(--card-bg);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow);
        padding: 20px 30px;
        margin-bottom: 15px;
        text-align: left;
    }

    .search-section .el-form-item {
        margin-bottom: 10px;
    }

    .search-section .el-form-item__label {
        text-align: left;
        width: auto;
        margin-right: 15px;
    }

    .search-section .el-form-item__content {
        text-align: left;
    }

    /* 按钮样式 */
    .search-btn {
        background-color: var(--accent-purple) !important;
        border-color: var(--accent-purple) !important;
        color: #FFFFFF !important;
    }
    .search-btn:hover {
        background-color: #8B4DD9 !important;
        border-color: #8B4DD9 !important;
    }
    .reset-btn {
        background-color: #F3F4F6 !important;
        border-color: #D1D5DB !important;
        color: var(--text-primary) !important;
    }
    .reset-btn:hover {
        background-color: #E5E7EB !important;
        border-color: #9CA3AF !important;
    }
    /* 核心指标卡片区域 (第二排) */
    .kpi-row {
        display: grid;
        grid-template-columns: 1fr 1.25fr 1fr; /* 第二个卡片再降低宽度 */
        gap: 25px;
        margin-bottom: 30px; /* KPI 与下方主内容区的间距 */
    }
    .kpi-card {
        background: var(--card-bg);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow);
        padding: 25px;
        display: flex;
        align-items: center;
        gap: 15px;
        transition: transform 0.2s;
        text-align: left;
    }
    .kpi-card:hover {
        transform: translateY(-3px);
    }
    /* 扩展的KPI卡片（第二个卡片） */
    .kpi-card-extended {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
    }
    .kpi-card-left {
        display: flex;
        align-items: center;
        gap: 15px;
        flex-shrink: 0;
    }
    .kpi-divider {
        width: 1px;
        height: 50px;
        background-color: #E5E7EB;
        margin: 0 8px;
        flex-shrink: 0;
    }
    .kpi-card-right {
        flex: 1;
        display: flex;
        justify-content: flex-start;
        align-items: center;
    }
    .stats-column {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 60%;
    }
    .stats-group {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 0px; /* 右侧左右文字间隙更紧凑 */
    }
    .stats-divider {
        width: 100%;
        height: 1px;
        background-color: #E5E7EB;
        margin: 2px 0;
    }
    .stat-item {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        text-align: left;
        min-width: 0; /* 允许内容收缩 */
    }
    .stat-label {
        font-size: 11px;
        color: var(--text-secondary);
        margin-bottom: 2px;
        font-weight: 600;
        white-space: nowrap;
    }
    .stat-value {
        font-size: 18px;
        font-weight: 700;
        white-space: nowrap;
    }
    .stat-value.success {
        color: #4CAF50;
    }
    .stat-value.failure {
        color: #F56C6C;
    }
    .kpi-info .label {
        font-size: 14px;
        color: var(--text-secondary);
        display: block;
        margin-bottom: 4px;
        font-weight: 600;
    }
    .kpi-info .value {
        font-size: 28px;
        font-weight: 800;
    }
    .icon-box {
        font-size: 32px;
    }
    /* 颜色主题 */
    #overallUtilizationValue { color: var(--accent-orange); }
    #totalTasksValue { color: var(--accent-purple); }
    #maxLoadValue { color: var(--accent-blue); }
    /* --- 主内容区 (甘特图 + 详情侧边栏 - 第三排) --- */
    .main-content-grid {
        display: grid;
        /* 左侧（甘特图）占 4 份，右侧（详情卡片）占 1 份 */
        grid-template-columns: 4fr 1fr;
        gap: 25px;
        /* 关键点: align-items: stretch; 确保子项拉伸至容器高度，实现左右高度一致 */
        align-items: stretch;
    }

    /* 响应式调整：只有在屏幕宽度小于 800px 时才进行堆叠 */
    @media (max-width: 800px) {
        .kpi-row {
            grid-template-columns: 1fr; /* 手机端时堆叠 KPI 卡片 */
        }
        .kpi-card-extended {
            flex-direction: column;
            align-items: stretch;
        }
        .kpi-divider {
            width: 100%;
            height: 1px;
            margin: 15px 0;
        }
        .kpi-card-right {
            margin-top: 0;
        }
        .stats-column {
            gap: 6px;
        }
        .stats-group {
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
        }
        .main-content-grid {
            grid-template-columns: 1fr; /* 手机端时堆叠主内容区 */
        }
        .details-sidebar {
            order: -1; /* 详情栏置顶 */
        }
    }
    /* 图表容器 */
    .chart-section {
        background: var(--card-bg);
        border-radius: var(--radius-lg);
        padding: 30px;
        box-shadow: var(--shadow);
        display: flex;
        flex-direction: column;
        min-height: 500px;
    }

    /* 两个图表共享的标题样式 */
    .section-header {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        margin-bottom: 10px; /* header 间距 */
        margin-top: 0;
        border-left: 6px solid var(--accent-purple);
        padding-left: 15px;
        flex-shrink: 0; /* 确保标题不被压缩 */
        text-align: left;
    }
    .section-title { font-size: 20px; font-weight: 700; margin-bottom: 5px; text-align: left; }
    .section-sub { font-size: 12px; color: var(--text-secondary); font-weight: normal; text-transform: uppercase; text-align: left; }
    /* 单个 ECharts 容器来容纳两个 Grid */
    #masterChart {
        width: 100%;
        flex-grow: 1;
        min-height: 700px; /* 保证足够的绘图空间 */
    }

    /* 图表主体包裹层：用于 v-loading 与空状态覆盖 */
    .chart-body {
        position: relative;
        flex-grow: 1;
        min-height: 700px;
    }

    .chart-empty-overlay {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255, 255, 255, 0.85);
        z-index: 2;
        pointer-events: none; /* 不阻塞 loading 的遮罩，也不影响布局 */
    }

    /* 分隔线 (用于视觉区分图表区域) */
    .chart-separator {
        height: 1px;
        background-color: #E5E7EB;
        margin: 10px 0;
        flex-shrink: 0;
    }
    /* --- 详情侧边栏 (Task Details) --- */
    .details-sidebar {
        background: var(--card-bg);
        border-radius: var(--radius-lg);
        padding: 25px;
        box-shadow: var(--shadow);
        height: 100%;
        min-height: 100%;
        display: flex;
        flex-direction: column;
    }
    .sidebar-title {
        font-size: 18px;
        font-weight: 700;
        color: var(--text-primary);
        margin-bottom: 20px;
        border-bottom: 2px solid #E5E7EB;
        padding-bottom: 10px;
        text-align: left;
    }
    #taskDetailsContent {
        flex-grow: 1;
    }
    .detail-item {
        margin-bottom: 15px;
        padding-top: 8px;
        border-bottom: 1px dashed #E5E7EB;
        text-align: left;
    }
    .detail-item:last-child {
        border-bottom: none;
    }
    .detail-item .label {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-secondary);
        margin-bottom: 3px;
        display: block;
        text-transform: uppercase;
        text-align: left;
    }
    .detail-item .value {
        font-size: 16px;
        font-weight: bold;
        color: var(--text-primary);
        text-align: left;
    }
    .detail-item .value.small {
        font-size: 14px;
        font-weight: 500;
        color: var(--text-primary);
        text-align: left;
    }
    .placeholder {
        text-align: left;
        padding: 40px 10px;
        color: var(--text-secondary);
        font-style: italic;
        height: 100%;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        flex-direction: column;
    }
</style>

