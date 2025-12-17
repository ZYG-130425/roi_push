<template>
  <div class="push-page">
    <!-- 比例缩放外层（用于小屏整体按比例缩放） -->
    <div class="scale-outer">
      <div
        class="scale-inner"
        :style="{ transform: `scale(${scaleRatio})`, width: designWidth + 'px' }"
      >
        <div class="page-container">
          <!-- 头部区域 -->
          <div class="header-section">
            <div class="header-row">
              <h1>推送管理</h1>
              <div class="filter-section">
                <div class="filter-row">
                  <div class="filter-item">
                    <el-select
                      v-model="reportType"
                      placeholder="请选择报表类型"
                      class="filter-select"
                      @change="handleReportTypeChange"
                    >
                      <el-option
                        v-for="item in reportTypes"
                        :key="item.value"
                        :label="item.label"
                        :value="item.value"
                      />
                    </el-select>
                  </div>
                  <div class="filter-item">
                    <el-select
                      v-model="selectedAccount"
                      filterable
                      clearable
                      placeholder="请选择账号"
                      class="filter-select"
                      @change="handleAccountChange"
                    >
                      <el-option
                        v-for="item in allAccounts"
                        :key="item.value"
                        :label="item.label"
                        :value="item.value"
                      />
                    </el-select>
                  </div>
                  <div class="filter-item">
                    <el-select
                      v-model="selectedGroup"
                      filterable
                      clearable
                      placeholder="请选择群聊"
                      class="filter-select"
                      @change="handleGroupChange"
                    >
                      <el-option
                        v-for="item in allGroups"
                        :key="item.value"
                        :label="item.label"
                        :value="item.value"
                      />
                    </el-select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 表格区域 -->
          <div class="table-section">
            <div class="table-container">
              <div class="table-scroll">
              <el-table 
                :data="currentPageData" 
                class="r-table"
                border
                :height="tableHeight"
                :table-layout="'auto'"
              >
                <el-table-column prop="accountName" label="账号简称" min-width="120" />
                <el-table-column prop="groupName" label="群聊名称" min-width="120" />
                <el-table-column label="操作" width="100" fixed="right">
                  <template #default>
                    <el-button
                      type="primary"
                      size="small"
                      @click="handlePush()"
                    >
                      推送
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
              </div>
            
            <div class="pagination-wrapper">
              <el-pagination
                v-model:current-page="currentPage"
                v-model:page-size="pageSize"
                :page-sizes="[5, 10, 20, 50]"
                :total="filteredTableData.length"
                layout="total, sizes, prev, pager, next, jumper"
                @size-change="handleSizeChange"
                @current-change="handleCurrentChange"
              />
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

// 通用类型
interface SelectOption {
  value: string
  label: string
}

interface TableRow {
  accountName: string
  groupName: string
  botConnection: string
  // 允许额外字段
  [key: string]: any
}

// 响应式数据
const selectedAccount = ref('')
const reportType = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const tableHeight = ref(400)
const loading = ref(false)

// 响应式标记（保留以备将来使用）
// const isMobile = ref(false)        // <= 768px
// const isTinyScreen = ref(false)    // <= 480px
// 比例缩放：按设计宽度压缩整体
const designWidth = 1200
const scaleRatio = ref(1)

// 报表类型选项
const reportTypes: SelectOption[] = [
  { value: 'roi', label: 'ROI报表' },
  { value: 'return', label: '退款率报表' }
]

// 账号与群聊枚举（从API获取）
const allAccounts = ref<SelectOption[]>([])
const selectedGroup = ref('')
const allGroups = ref<SelectOption[]>([])

// ROI报表数据
const roiTableData = ref<TableRow[]>([
  { accountName: '测试账号1', groupName: '产品讨论群', roi: 125.5, revenue: 12500, cost: 10000, botConnection: 'https://api.example.com/bot1' },
  { accountName: '测试账号1', groupName: '产品反馈群', roi: 98.2, revenue: 9820, cost: 10000, botConnection: 'https://api.example.com/bot1-2' },
  { accountName: '测试账号2', groupName: '技术交流群', roi: 156.8, revenue: 15680, cost: 10000, botConnection: 'https://api.example.com/bot2' },
  { accountName: '测试账号2', groupName: '技术分享群', roi: 134.2, revenue: 13420, cost: 10000, botConnection: 'https://api.example.com/bot2-2' },
  { accountName: '测试账号3', groupName: '运营推广群', roi: 89.5, revenue: 8950, cost: 10000, botConnection: 'https://api.example.com/bot3' },
  { accountName: '测试账号3', groupName: '运营活动群', roi: 112.3, revenue: 11230, cost: 10000, botConnection: 'https://api.example.com/bot3-2' },
  { accountName: '管理员账号', groupName: '管理决策群', roi: 178.9, revenue: 17890, cost: 10000, botConnection: 'https://api.example.com/bot-admin' },
  { accountName: '管理员账号', groupName: '管理通知群', roi: 145.6, revenue: 14560, cost: 10000, botConnection: 'https://api.example.com/bot-admin-2' },
  { accountName: '用户账号1', groupName: '用户反馈群', roi: 167.4, revenue: 16740, cost: 10000, botConnection: 'https://api.example.com/bot-user1' },
  { accountName: '用户账号1', groupName: '用户交流群', roi: 123.7, revenue: 12370, cost: 10000, botConnection: 'https://api.example.com/bot-user1-2' },
  { accountName: '用户账号2', groupName: '用户支持群', roi: 198.1, revenue: 19810, cost: 10000, botConnection: 'https://api.example.com/bot-user2' },
  { accountName: '用户账号2', groupName: '用户活动群', roi: 156.3, revenue: 15630, cost: 10000, botConnection: 'https://api.example.com/bot-user2-2' },
  { accountName: '开发账号1', groupName: '开发讨论群', roi: 134.8, revenue: 13480, cost: 10000, botConnection: 'https://api.example.com/bot-dev1' },
  { accountName: '开发账号1', groupName: '代码审查群', roi: 112.9, revenue: 11290, cost: 10000, botConnection: 'https://api.example.com/bot-dev1-2' },
  { accountName: '开发账号2', groupName: '技术分享群', roi: 145.2, revenue: 14520, cost: 10000, botConnection: 'https://api.example.com/bot-dev2' },
  { accountName: '开发账号2', groupName: '架构设计群', roi: 167.5, revenue: 16750, cost: 10000, botConnection: 'https://api.example.com/bot-dev2-2' },
  { accountName: '运维账号1', groupName: '运维监控群', roi: 189.3, revenue: 18930, cost: 10000, botConnection: 'https://api.example.com/bot-ops1' },
  { accountName: '运维账号1', groupName: '故障处理群', roi: 156.7, revenue: 15670, cost: 10000, botConnection: 'https://api.example.com/bot-ops1-2' },
  { accountName: '运维账号2', groupName: '部署发布群', roi: 123.4, revenue: 12340, cost: 10000, botConnection: 'https://api.example.com/bot-ops2' },
  { accountName: '运维账号2', groupName: '性能优化群', roi: 178.6, revenue: 17860, cost: 10000, botConnection: 'https://api.example.com/bot-ops2-2' }
])

// 退款率报表数据
const refundTableData = ref<TableRow[]>([
  { accountName: '测试账号1', groupName: '产品讨论群', refundRate: 5.2, totalOrders: 1000, refundOrders: 52, botConnection: 'https://api.example.com/bot1' },
  { accountName: '测试账号1', groupName: '产品反馈群', refundRate: 8.7, totalOrders: 800, refundOrders: 70, botConnection: 'https://api.example.com/bot1-2' },
  { accountName: '测试账号2', groupName: '技术交流群', refundRate: 3.1, totalOrders: 1200, refundOrders: 37, botConnection: 'https://api.example.com/bot2' },
  { accountName: '测试账号2', groupName: '技术分享群', refundRate: 4.5, totalOrders: 900, refundOrders: 41, botConnection: 'https://api.example.com/bot2-2' },
  { accountName: '测试账号3', groupName: '运营推广群', refundRate: 12.3, totalOrders: 600, refundOrders: 74, botConnection: 'https://api.example.com/bot3' },
  { accountName: '测试账号3', groupName: '运营活动群', refundRate: 7.8, totalOrders: 750, refundOrders: 59, botConnection: 'https://api.example.com/bot3-2' },
  { accountName: '管理员账号', groupName: '管理决策群', refundRate: 2.1, totalOrders: 1500, refundOrders: 32, botConnection: 'https://api.example.com/bot-admin' },
  { accountName: '管理员账号', groupName: '管理通知群', refundRate: 3.8, totalOrders: 1100, refundOrders: 42, botConnection: 'https://api.example.com/bot-admin-2' },
  { accountName: '用户账号1', groupName: '用户反馈群', refundRate: 6.4, totalOrders: 950, refundOrders: 61, botConnection: 'https://api.example.com/bot-user1' },
  { accountName: '用户账号1', groupName: '用户交流群', refundRate: 9.2, totalOrders: 850, refundOrders: 78, botConnection: 'https://api.example.com/bot-user1-2' },
  { accountName: '用户账号2', groupName: '用户支持群', refundRate: 4.7, totalOrders: 1300, refundOrders: 61, botConnection: 'https://api.example.com/bot-user2' },
  { accountName: '用户账号2', groupName: '用户活动群', refundRate: 5.9, totalOrders: 1000, refundOrders: 59, botConnection: 'https://api.example.com/bot-user2-2' },
  { accountName: '开发账号1', groupName: '开发讨论群', refundRate: 3.3, totalOrders: 1200, refundOrders: 40, botConnection: 'https://api.example.com/bot-dev1' },
  { accountName: '开发账号1', groupName: '代码审查群', refundRate: 2.8, totalOrders: 1100, refundOrders: 31, botConnection: 'https://api.example.com/bot-dev1-2' },
  { accountName: '开发账号2', groupName: '技术分享群', refundRate: 4.1, totalOrders: 1000, refundOrders: 41, botConnection: 'https://api.example.com/bot-dev2' },
  { accountName: '开发账号2', groupName: '架构设计群', refundRate: 3.6, totalOrders: 1150, refundOrders: 41, botConnection: 'https://api.example.com/bot-dev2-2' },
  { accountName: '运维账号1', groupName: '运维监控群', refundRate: 2.5, totalOrders: 1400, refundOrders: 35, botConnection: 'https://api.example.com/bot-ops1' },
  { accountName: '运维账号1', groupName: '故障处理群', refundRate: 3.9, totalOrders: 1050, refundOrders: 41, botConnection: 'https://api.example.com/bot-ops1-2' },
  { accountName: '运维账号2', groupName: '部署发布群', refundRate: 5.4, totalOrders: 900, refundOrders: 49, botConnection: 'https://api.example.com/bot-ops2' },
  { accountName: '运维账号2', groupName: '性能优化群', refundRate: 4.2, totalOrders: 1200, refundOrders: 50, botConnection: 'https://api.example.com/bot-ops2-2' }
])

// 默认表格数据
const defaultTableData = ref<TableRow[]>([
  { accountName: '测试账号1', groupName: '产品讨论群', botConnection: 'https://api.example.com/bot1' },
  { accountName: '测试账号1', groupName: '产品反馈群', botConnection: 'https://api.example.com/bot1-2' },
  { accountName: '测试账号2', groupName: '技术交流群', botConnection: 'https://api.example.com/bot2' },
  { accountName: '测试账号2', groupName: '技术分享群', botConnection: 'https://api.example.com/bot2-2' },
  { accountName: '测试账号3', groupName: '运营推广群', botConnection: 'https://api.example.com/bot3' },
  { accountName: '测试账号3', groupName: '运营活动群', botConnection: 'https://api.example.com/bot3-2' },
  { accountName: '管理员账号', groupName: '管理决策群', botConnection: 'https://api.example.com/bot-admin' },
  { accountName: '管理员账号', groupName: '管理通知群', botConnection: 'https://api.example.com/bot-admin-2' },
  { accountName: '用户账号1', groupName: '用户反馈群', botConnection: 'https://api.example.com/bot-user1' },
  { accountName: '用户账号1', groupName: '用户交流群', botConnection: 'https://api.example.com/bot-user1-2' },
  { accountName: '用户账号2', groupName: '用户支持群', botConnection: 'https://api.example.com/bot-user2' },
  { accountName: '用户账号2', groupName: '用户活动群', botConnection: 'https://api.example.com/bot-user2-2' },
  { accountName: '开发账号1', groupName: '开发讨论群', botConnection: 'https://api.example.com/bot-dev1' },
  { accountName: '开发账号1', groupName: '代码审查群', botConnection: 'https://api.example.com/bot-dev1-2' },
  { accountName: '开发账号2', groupName: '技术分享群', botConnection: 'https://api.example.com/bot-dev2' },
  { accountName: '开发账号2', groupName: '架构设计群', botConnection: 'https://api.example.com/bot-dev2-2' },
  { accountName: '运维账号1', groupName: '运维监控群', botConnection: 'https://api.example.com/bot-ops1' },
  { accountName: '运维账号1', groupName: '故障处理群', botConnection: 'https://api.example.com/bot-ops1-2' },
  { accountName: '运维账号2', groupName: '部署发布群', botConnection: 'https://api.example.com/bot-ops2' },
  { accountName: '运维账号2', groupName: '性能优化群', botConnection: 'https://api.example.com/bot-ops2-2' }
])

// 获取当前报表数据
const getCurrentTableData = (): TableRow[] => {
  switch (reportType.value) {
    case 'roi':
      return roiTableData.value as unknown as TableRow[]
    case 'return':
      return refundTableData.value as unknown as TableRow[]
    default:
      return defaultTableData.value as unknown as TableRow[]
  }
}

// 根据选择的账号和报表类型过滤数据
const filteredTableData = computed<TableRow[]>(() => {
  let data = getCurrentTableData()
  
  if (selectedAccount.value) {
    data = data.filter((item: TableRow) => item.accountName === selectedAccount.value)
  }
  if (selectedGroup.value) {
    data = data.filter((item: TableRow) => item.groupName === selectedGroup.value)
  }
  
  return data
})

// 当前页显示的数据
const currentPageData = computed<TableRow[]>(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredTableData.value.slice(start, end)
})

// 仅高度计算（基于实际DOM高度，使表格区域固定）
const calculateTableHeight = async () => {
  await nextTick()
  const viewport = window.innerHeight
  const headerEl = document.querySelector('.header-section') as HTMLElement | null
  const paginationEl = document.querySelector('.pagination-wrapper') as HTMLElement | null
  const headerHeight = headerEl ? headerEl.offsetHeight : 120
  const paginationHeight = paginationEl ? paginationEl.offsetHeight : 80
  const verticalPadding = 32 // push-page 上下 padding 16+16
  const gapBetweenCards = 24 // header 与表格之间间距
  const safe = 16 // 安全余量
  tableHeight.value = Math.max(
    320,
    viewport - headerHeight - paginationHeight - verticalPadding - gapBetweenCards - safe
  )
}

// 这个函数已经被下面的异步版本替代

// 账号选择变化处理
const handleAccountChange = () => {
  currentPage.value = 1 // 重置到第一页
}

// 群聊选择变化处理
const handleGroupChange = () => {
  currentPage.value = 1
}

// 分页大小变化处理
const handleSizeChange = (val: number) => {
  pageSize.value = val
  currentPage.value = 1 // 重置到第一页
}

// 当前页变化处理
const handleCurrentChange = (val: number) => {
  currentPage.value = val
}

// 推送处理（确认 -> 调用Webhook）
const handlePush = async () => {
  try {
    if (!reportType.value || !selectedAccount.value) {
      ElMessage.warning('请先选择报表类型与账号')
      return
    }

    await ElMessageBox.confirm(
      `确认发起推送吗${selectedGroup.value ? `（目标群：${selectedGroup.value}）` : ''}？`,
      '确认推送',
      { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' }
    )

    const payload: Record<string, any> = {
      reportType: reportType.value,
      accountName: selectedAccount.value
    }
    if (selectedGroup.value) payload.groupName = selectedGroup.value

    const resp = await fetch('https://api.yingdao.com/api/tool/ipaas/webhook/callback/861504994269851648', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    })

    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      throw new Error(`推送失败(${resp.status}) ${text || resp.statusText}`)
    }

    ElMessage.success('推送已完成')
  } catch (err: any) {
    if (err?.message?.includes('cancel')) return
    ElMessage.error(err?.message || '推送失败')
  }
}

// 窗口大小变化处理
const handleResize = () => { calculateTableHeight() }

// API相关函数
const accessToken = async (): Promise<string | null> => {
  try {
    const apiBaseUrl = '/api'  // 统一使用 /api，通过 Nginx 代理

    console.log('API Base URL:', apiBaseUrl)
    
    const response = await fetch(`${apiBaseUrl}/user/sign-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        domain: 'guanbi',
        loginId: '60004734',
        password: 'NjAwMDQ3MzQ='
      })
    })
    
    console.log('Response status:', response.status)
    console.log('Response headers:', Object.fromEntries(response.headers.entries()))
    
    if (response.ok) {
      const data = await response.json()
      console.log('Token response:', data)
      return data.uIdToken
    } else {
      const errorText = await response.text()
      console.error('获取token失败:', response.status, errorText)
      ElMessage.error(`获取token失败: ${response.status} - ${errorText}`)
      return null
    }
  } catch (error) {
    console.error('获取token错误:', error)
    ElMessage.error(`获取token错误: ${error}`)
    return null
  }
}

const dataSourceRes = async (
  token: string,
  params: { offset: number; limit: number } = { offset: 0, limit: 1000 }
): Promise<{ columns: string[]; combinedData: TableRow[]; error?: string }> => {
  try {
    // 使用真实的data_source API
    // const apiBaseUrl = import.meta.env.DEV ? '/api' : 'https://gydata.chicmax.net/api'
    const apiBaseUrl = '/api'
    const response = await fetch(`${apiBaseUrl}/data-source/xaaad4c6d483f4eabb990c5b/preview-with-filter`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Auth-Token': token
      },
      body: JSON.stringify(params)
    })
    

    
    if (response.ok || response.status === 401) {
      const ds: any = await response.json()
      
      // 提取字段名
      const columns: string[] = ds?.columns ? (ds.columns as any[]).map((col: any) => String(col.name)) : []
      
      // 提取数据并映射到固定字段
      const mappedData: TableRow[] = Array.isArray(ds?.preview)
        ? (ds.preview as any[]).map((row: any[]) => {
            const rowData: Record<string, any> = {}
            columns.forEach((col: string, index: number) => {
              rowData[col] = row[index]
            })
            return {
              accountName:
                rowData['账号简称'] || rowData['accountName'] || rowData['账号'] || '未知账号',
              groupName:
                rowData['所推送的群名称'] || rowData['groupName'] || rowData['群名称'] || '未知群聊',
              botConnection:
                rowData['机器人连接'] || rowData['botConnection'] || rowData['机器人'] || '未知连接'
            }
          })
        : []
      
      return { columns: [], combinedData: mappedData }
    } else {
      console.error('获取数据失败:', response.status, response.statusText)
      return { columns: [], combinedData: [], error: `请求失败: ${response.status}` }
    }
  } catch (error) {
    console.error('获取数据错误:', error)
    return { columns: [], combinedData: [] }
  }
}

// 加载真实数据
const loadRealData = async (): Promise<void> => {
  if (!reportType.value) {
    ElMessage.warning('请先选择报表类型')
    return
  }
  
  loading.value = true
  try {
    const token = await accessToken()
    if (!token) {
      ElMessage.error('获取访问令牌失败')
      return
    }
    
    const { combinedData, error } = await dataSourceRes(token)
    
    if (error) {
      ElMessage.error(error)
      return
    }
    
    if (combinedData.length > 0) {
      // 从数据中提取唯一的账号列表
      const uniqueAccounts = [...new Set(combinedData.map((item: TableRow) => item.accountName))]
        .filter(account => account && account !== '未知账号')
        .map(account => ({
          value: account,
          label: account
        }))
      // 从数据中提取唯一的群聊列表
      const uniqueGroups = [...new Set(combinedData.map((item: TableRow) => item.groupName))]
        .filter(group => group && group !== '未知群聊')
        .map(group => ({
          value: group,
          label: group
        }))
      
      // 更新账号下拉框选项
      allAccounts.value = uniqueAccounts as SelectOption[]
      allGroups.value = uniqueGroups as SelectOption[]
      
      // 首次加载后，将数据同步到三个数据源，切换类型不再重新请求
      roiTableData.value = combinedData as unknown as any
      refundTableData.value = combinedData as unknown as any
      defaultTableData.value = combinedData as unknown as any
      
      ElMessage.success(`成功加载 ${combinedData.length} 条数据，${uniqueAccounts.length} 个账号`)
    } else {
      ElMessage.warning('没有获取到数据')
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 报表类型变化时仅重置分页与筛选，不重新加载
const handleReportTypeChange = async () => {
  currentPage.value = 1 // 重置到第一页
  selectedAccount.value = '' // 清空账号选择
  selectedGroup.value = '' // 清空群聊选择
}

// 组件挂载时初始化
onMounted(() => {
  calculateTableHeight()
  window.addEventListener('resize', handleResize)
  // 初始化断点标记
  handleResize()
  
  // 默认加载ROI报表数据
  reportType.value = 'roi'
  loadRealData()
})

// 组件卸载时清理
onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
/* 最初版页面容器与卡片布局（精简层次版） */
.push-page { min-height: 100vh; background-color: #fafafa; padding: 16px; width: 100%; overflow: hidden; }
:global(html) { box-sizing: border-box; }
:global(*), :global(*::before), :global(*::after) { box-sizing: inherit; }
:global(html), :global(body), :global(#app) { width: 100%; max-width: 100%; }

.page-container { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; width: 100%; height: calc(100vh - 32px); }

/* 头部卡片固定在顶部 */
.header-section {
  position: sticky;
  top: 0;
  z-index: 20;
  background: white;
  border-radius: 6px;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  padding: 20px;
  width: 100%;
}

.header-row { display: flex; justify-content: space-between; align-items: center; gap: 20px; width: 100%; }
.header-section h1 { margin: 0; color: #1f2937; font-size: 20px; font-weight: 500; white-space: nowrap; }
.filter-section { flex: 1; min-width: 0; }
.filter-row { display: flex; gap: 20px; flex-wrap: wrap; width: 100%; }
.filter-item { display: flex; flex-direction: column; min-width: 200px; flex: 1; min-width: 0; }
.filter-select { width: 100%; }

/* 表格区域固定占满剩余空间 */
.table-section { flex: 1; display: flex; flex-direction: column; width: 100%; min-height: 0; }
.table-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 6px;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  overflow: hidden;
  width: 100%;
  min-height: 0;
}
.table-scroll { width: 100%; height: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.r-table { min-width: 500px; }

.pagination-wrapper { display: flex; justify-content: center; padding: 16px; background: white; width: 100%; }

:deep(.el-table) { flex: 1; width: 100%; }
:deep(.el-table__inner-wrapper), :deep(.el-table__body-wrapper) { width: 100% !important; }
:deep(.el-table th) { background-color: #f9fafb; color: #374151; font-weight: 500; font-size: 14px; }
:deep(.el-table td) { font-size: 14px; }
:deep(.el-table tr:hover td) { background-color: #f8fafc; }

.roi-value { color: #67c23a; font-weight: 600; }
.revenue-value { color: #409eff; font-weight: 500; }
.cost-value { color: #e6a23c; font-weight: 500; }
.refund-rate-value { color: #f56c6c; font-weight: 600; }
.order-value, .refund-value { color: #606266; font-weight: 500; }

:deep(.el-button--primary) { background-color: #409eff; border-color: #409eff; font-size: 12px; padding: 5px 12px; }
:deep(.el-button--primary:hover) { background-color: #66b1ff; border-color: #66b1ff; }

:deep(.el-pagination) { justify-content: center; }
:deep(.el-pagination .el-pagination__total) { color: #606266; font-weight: 500; }
:deep(.el-pagination .el-pager li) { color: #606266; }
:deep(.el-pagination .el-pager li.is-active) { color: #409eff; font-weight: 600; }

/* 手机端竖着居中布局 */
@media (max-width: 768px) {
  .push-page { 
    padding: 16px; 
    display: flex;
    justify-content: center;
    align-items: flex-start;
    background-color: #f5f5f5;
  }
  
  .scale-outer {
    width: 100%;
    display: flex;
    justify-content: center;
  }
  
   .scale-inner {
     width: 100% !important;
     max-width: 400px;
     transform: none !important;
   }
   
   .page-container { 
     gap: 16px; 
     height: auto;
     max-width: 400px;
     margin: 0 auto;
   }
  
  .header-section { 
    padding: 20px; 
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
  
  .header-row { 
    flex-direction: column; 
    align-items: center; 
    gap: 16px; 
  }
  
  .header-section h1 { 
    font-size: 24px; 
    text-align: center; 
    font-weight: 600;
  }
  
  .filter-section {
    width: 100%;
  }
  
  .filter-row { 
    flex-direction: column; 
    gap: 16px; 
  }
  
  .filter-item { 
    min-width: auto; 
    width: 100%;
  }
  
  .table-section {
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    overflow: hidden;
  }
  
  .pagination-wrapper { 
    padding: 16px; 
  }
  
  .r-table { 
    min-width: 100%; 
  }
}

@media (max-width: 480px) {
  .push-page { 
    padding: 12px; 
  }
  
  .page-container { 
    gap: 12px; 
  }
  
  .header-section { 
    padding: 16px; 
  }
  
  .header-section h1 { 
    font-size: 20px; 
  }
  
  .filter-row { 
    gap: 12px; 
  }
  
  .pagination-wrapper { 
    padding: 12px; 
  }
  
  :deep(.el-pagination .el-pagination__jump) { 
    display: none; 
  }
  
  :deep(.el-pagination .el-pagination__sizes) { 
    display: none; 
  }
}
</style>
