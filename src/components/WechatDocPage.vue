<template>
  <div class="wechat-doc-page">
    <div class="page-container">
      <!-- 头部区域 -->
      <div class="header-section">
        <h1 class="header-title">企业微信文档管理</h1>

        <!-- 搜索区域 -->
        <div class="search-section">
          <el-form :inline="true">
            <el-form-item label="表格名称">
              <el-input
                v-model="searchForm.doc_name"
                placeholder="请输入表格名称"
                style="width: 220px"
                clearable
                @clear="handleSearch"
                @keyup.enter="handleSearch"
              />
            </el-form-item>
            <el-form-item label="表格docid">
              <el-input
                v-model="searchForm.docid"
                placeholder="请输入docid或URL"
                style="width: 220px"
                clearable
                @clear="handleSearch"
                @keyup.enter="handleSearch"
              />
            </el-form-item>
            <el-form-item>
              <div class="button-group">
                <el-button type="primary" @click="handleSearch">搜索</el-button>
                <el-button @click="handleReset">重置</el-button>
                <el-button type="success" @click="createDialogVisible = true">
                  新建表格
                </el-button>
                <el-button 
                  class="ai-magic-button" 
                  @click="jsonToSqlDialogVisible = true"
                >
                  AI生成SQL
                </el-button>
              </div>
            </el-form-item>
          </el-form>
        </div>
      </div>

      <!-- 表格区域 -->
      <div class="table-section">
        <div class="table-container">
          <el-table
            :data="tableData"
            v-loading="loading"
            border
            style="width: 100%"
          >
            <el-table-column prop="doc_name" label="文件名称" min-width="150" />
            <el-table-column label="表格docid" min-width="60">
              <template #default="{ row }">
                <el-button
                  v-if="getTableJsonText(row)"
                  type="text"
                  @click="handleViewTableJson(row)"
                >
                  查看JSON
                </el-button>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="spaceid" label="空间spaceid" min-width="200" show-overflow-tooltip />
            <el-table-column prop="createdAt" label="创建时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.createdAt) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="240" fixed="right">
              <template #default="{ row }">
                <div class="action-buttons">
                  <el-button
                    type="primary"
                    size="small"
                    @click="handleViewSheets(row)"
                    :loading="rowLoadingMap.get(row.id) || false"
                  >
                    查看Sheet
                  </el-button>
                  <el-button
                    type="success"
                    size="small"
                    @click="handleModifyAdmin(row)"
                  >
                    修改管理员
                  </el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>

          <!-- 分页 -->
          <div class="pagination-container">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handleCurrentChange"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 查看Sheet列表对话框 -->
    <el-dialog
      v-model="sheetDialogVisible"
      :title="`${currentDocName || ''} - Sheet列表`"
      width="800px"
    >
      <!-- 搜索框 -->
      <div class="sheet-search-section">
        <el-input
          v-model="sheetSearchKeyword"
          placeholder="请输入Sheet ID或Sheet名称进行搜索"
          clearable
          style="width: 100%"
          @input="handleSheetSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
      
      <!-- 表格 -->
      <el-table 
        :data="paginatedSheetList" 
        border 
        style="width: 100%" 
        v-loading="sheetLoading"
      >
        <el-table-column prop="sheetId" label="Sheet ID" />
        <el-table-column prop="title" label="Sheet名称" />
      </el-table>
      
      <!-- 分页 -->
      <div class="sheet-pagination-container">
        <el-pagination
          v-model:current-page="sheetCurrentPage"
          v-model:page-size="sheetPageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredSheetList.length"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSheetSizeChange"
          @current-change="handleSheetCurrentChange"
        />
      </div>
    </el-dialog>

    <!-- 新建智能表格对话框 -->
    <el-dialog
      v-model="createDialogVisible"
      title="新建智能表格"
      width="600px"
    >
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="表格名称" required>
          <el-input v-model="createForm.doc_name" placeholder="请输入表格名称" />
        </el-form-item>
        <el-form-item label="空间ID">
          <el-input 
            value="s.wx7859cc1424e4f8b6.718871352q9q" 
            readonly
            disabled
          />
        </el-form-item>
        <el-form-item label="父目录ID">
          <el-input 
            value="s.wx7859cc1424e4f8b6.718871352q9q" 
            readonly
            disabled
          />
        </el-form-item>
        <el-form-item label="管理员用户" required>
          <el-select
            v-model="createForm.admin_mobiles"
            multiple
            filterable
            remote
            :remote-method="handleMobileSearch"
            @change="handleMobileChange"
            placeholder="请输入手机号进行搜索，最多选择3个"
            :loading="mobileSearchLoading"
            :max-collapse-tags="3"
          >
            <el-option
              v-for="item in mobileOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <div v-if="createForm.admin_mobiles.length > 0" class="mobile-userid-info">
            <div v-for="(mobile, index) in createForm.admin_mobiles" :key="index" class="mobile-item">
              <span>手机号: {{ mobile }}</span>
              <span v-if="mobileToUserIdMap[mobile]" class="userid-info"> → UserID: {{ mobileToUserIdMap[mobile] }}</span>
              <span v-else class="loading-info"> (查询中...) </span>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleCreate" :loading="creating">
            确定
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看JSON对话框 -->
    <el-dialog
      v-model="jsonDialogVisible"
      :title="currentJsonRow ? `${currentJsonRow.doc_name || ''} - 表格docid` : '表格结构JSON'"
      width="1000px"
    >
      <div class="json-container">
        <pre class="json-content">{{ formattedJsonText }}</pre>
      </div>
      <template #footer>
        <div class="json-dialog-footer">
          <el-button @click="jsonDialogVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleCopyJson">复制</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- JSON转SQL对话框 -->
    <el-dialog
      v-model="jsonToSqlDialogVisible"
      title="AI生成SQL"
      width="900px"
      :close-on-click-modal="false"
    >
      <el-form label-position="top" class="json-to-sql-form">
        <el-form-item label="输入JSON数据" class="form-item-title">
          <el-input
            v-model="jsonToSqlInput"
            type="textarea"
            :rows="5"
            placeholder="在此粘贴JSON数据..."
            style="font-family: monospace;"
            class="json-input-textarea"
            :disabled="isGeneratingSQL"
          />
        </el-form-item>
        <el-form-item class="form-item-actions">
          <el-button 
            class="ai-magic-button" 
            @click="handleGenerateSQL" 
            :loading="isGeneratingSQL"
            :disabled="!jsonToSqlInput.trim()"
          >
            生成SQL
          </el-button>
          <el-button class="ai-magic-button-secondary" @click="handleClearSQL">清空</el-button>
        </el-form-item>
        <el-form-item label="生成的SQL" class="form-item-title" v-if="jsonToSqlOutput">
          <div class="sql-output-container" ref="sqlOutputContainerRef">
            <pre ref="sqlOutputRef" class="sql-output-content hljs" v-html="highlightedSQL"></pre>
          </div>
          <div class="sql-actions" v-if="sqlGenerated">
            <el-button class="ai-magic-button" @click="handleCopySQL">复制SQL</el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="ai-magic-button-secondary" @click="handleCloseJsonToSqlDialog">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 修改管理员对话框 -->
    <el-dialog
      v-model="modifyAdminDialogVisible"
      :title="`${currentModifyDocName || ''} - 修改管理员`"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        :model="modifyAdminForm"
        label-width="120px"
        ref="modifyAdminFormRef"
      >
        <el-form-item label="管理员用户">
          <el-select
            v-model="modifyAdminForm.admin_mobiles"
            multiple
            filterable
            remote
            :remote-method="handleModifyAdminMobileSearch"
            @change="handleModifyAdminMobileChange"
            placeholder="请输入手机号进行搜索，最多选择3个"
            :max-collapse-tags="3"
            style="width: 100%"
            clearable
            :loading="modifyAdminMobileSearchLoading"
          >
            <el-option
              v-for="item in modifyAdminMobileOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <div v-if="modifyAdminForm.admin_mobiles.length > 0" class="mobile-userid-info">
            <div v-for="(mobile, index) in modifyAdminForm.admin_mobiles" :key="index" class="mobile-item">
              <span>手机号: {{ mobile }}</span>
              <span v-if="modifyAdminMobileToUserIdMap[mobile]" class="userid-info"> → UserID: {{ modifyAdminMobileToUserIdMap[mobile] }}</span>
              <span v-else class="loading-info"> (查询中...) </span>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleCancelModifyAdmin">取消</el-button>
        <el-button type="primary" @click="handleConfirmModifyAdmin" :loading="modifyingAdmin">
          确定修改
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import hljs from 'highlight.js'
import 'highlight.js/styles/github.css'
import {
  getAccessToken,
  createWechatWorkDoc,
  getSmartsheetSheet,
  saveDocRecord,
  getDocList,
  getUserIdByMobile,
  modifyDocMember,
  type DocRecord,
  type SheetInfo,
  type GetUserIdByMobileResponse
} from '../utils/wechatDocApi'
import { generateSparkSQLStream } from '../utils/kimiApi'
import { copyToClipboard } from '../utils/clipboard'

// 企业微信配置
const CORPID = 'wx7859cc1424e4f8b6'
const CORPSECRET = 'PANI9fD08LZugRUiDCS-z4W5Kf8tWm8mCTzZAmBtBfY'

// 后端API认证Token
const AUTH_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGVOYW1lIjoicm9vdCIsImlhdCI6MTcyODcyNTgwMCwiZXhwIjozMzI4NjMyNTgwMH0.LuLNaz-H8rXQrWl6kaqHM0skWEsT5FGWJcf3Xp5JrPA'

// 创建表单
const createForm = ref({
  doc_name: '',
  admin_mobiles: [] as string[]
})

// 手机号搜索相关
const mobileOptions = ref<Array<{ value: string; label: string }>>([])
const mobileSearchLoading = ref(false)
const mobileToUserIdMap = ref<Record<string, string>>({})
const mobileSearchDebounceTimer = ref<number | null>(null)

// JSON转SQL相关
const jsonToSqlDialogVisible = ref(false)
const jsonToSqlInput = ref('')
const jsonToSqlOutput = ref('')
const isGeneratingSQL = ref(false)
const sqlGenerated = ref(false)
const sqlOutputRef = ref<HTMLElement | null>(null)
// 打字机效果相关
const typewriterQueue = ref<string[]>([])
const typewriterTimer = ref<number | null>(null)
const pendingChunks = ref<string>('')
const sqlOutputContainerRef = ref<HTMLElement | null>(null)

// SQL高亮显示（带彩虹飞溅效果）
const highlightedSQL = computed(() => {
  if (!jsonToSqlOutput.value) return ''
  
  let highlighted = ''
  try {
    highlighted = hljs.highlight(jsonToSqlOutput.value, {
      language: 'sql',
      ignoreIllegals: true
    }).value
  } catch (e) {
    console.error('Highlight error:', e)
    highlighted = jsonToSqlOutput.value.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  
  // 替换换行符
  highlighted = highlighted.replace(/\n/g, '<br>')
  
  // 如果正在生成或队列不为空，添加彩虹飞溅效果
  const isTyping = isGeneratingSQL.value || typewriterQueue.value.length > 0 || typewriterTimer.value !== null
  
  if (isTyping && highlighted.length > 0) {
    // 直接在末尾添加彩虹光标
    highlighted += '<span class="rainbow-cursor"></span>'
    
    // 尝试对最后一个字符应用彩虹效果
    const textContent = jsonToSqlOutput.value
    if (textContent.length > 0) {
      const lastChar = textContent[textContent.length - 1]
      if (lastChar && lastChar !== '\n' && lastChar !== ' ') {
        // 转义特殊字符用于正则
        const lastCharEscaped = lastChar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        // 匹配最后一个字符（可能在HTML标签之后）
        const regex = new RegExp(`(${lastCharEscaped})(<br>|</[^>]*>|</span>)*$`)
        highlighted = highlighted.replace(regex, (_match, char, tags) => {
          return `<span class="rainbow-splash">${char}</span>${tags || ''}`
        })
      }
    }
  }
  
  return highlighted
})

// 修改管理员相关状态
const modifyAdminDialogVisible = ref(false)
const currentModifyDoc = ref<DocRecord | null>(null)
const currentModifyDocName = ref('')
const modifyAdminForm = ref({
  admin_mobiles: [] as string[]
})
const modifyAdminMobileOptions = ref<Array<{ value: string; label: string }>>([])
const modifyAdminMobileSearchLoading = ref(false)
const modifyAdminMobileToUserIdMap = ref<Record<string, string>>({})
const modifyAdminMobileSearchDebounceTimer = ref<number | null>(null)
const modifyingAdmin = ref(false)

// 滚动到底部函数
const scrollToBottom = async () => {
  await nextTick()
  if (sqlOutputRef.value) {
    sqlOutputRef.value.scrollTop = sqlOutputRef.value.scrollHeight
  }
}

// DOM 粒子：获取发射位置（优先彩虹光标，其次最后字符）
const getEmitterPosition = async (): Promise<{ x: number; y: number } | null> => {
  await nextTick()
  if (!sqlOutputRef.value || !sqlOutputContainerRef.value) return null

  const containerRect = sqlOutputContainerRef.value.getBoundingClientRect()

  // 1) 优先彩虹光标
  const cursorEl = sqlOutputRef.value.querySelector('.rainbow-cursor') as HTMLElement | null
  if (cursorEl) {
    const rect = cursorEl.getBoundingClientRect()
    return {
      x: rect.left - containerRect.left + rect.width / 2,
      y: rect.top - containerRect.top + rect.height / 2
    }
  }

  // 2) 其次最后的彩虹字符
  const splashEl = sqlOutputRef.value.querySelector('.rainbow-splash:last-of-type') as HTMLElement | null
  if (splashEl) {
    const rect = splashEl.getBoundingClientRect()
    return {
      x: rect.left - containerRect.left + rect.width / 2,
      y: rect.top - containerRect.top + rect.height / 2
    }
  }

  return null
}

// DOM 粒子：飞溅效果
const launchCharacterSplash = async () => {
  if (!sqlOutputContainerRef.value) return
  const pos = await getEmitterPosition()
  if (!pos) return

  const container = sqlOutputContainerRef.value
  const colors = ['#FF4136', '#FF851B', '#FFDC00', '#2ECC40', '#0074D9', '#B10DC9', '#F012BE']
  const numParticles = 8

  for (let i = 0; i < numParticles; i++) {
    const particle = document.createElement('span')
    particle.className = 'particle'
    const color = colors[Math.floor(Math.random() * colors.length)]
    particle.style.backgroundColor = color
    particle.style.boxShadow = 'none'
    const size = 4 // 固定4px，贴合demo
    particle.style.width = `${size}px`
    particle.style.height = `${size}px`
    particle.style.opacity = '1'

    // 初始位置：紧贴发射点，不做环形分散
    particle.style.left = `${pos.x}px`
    particle.style.top = `${pos.y}px`
    // 初始状态保持在中心
    particle.style.transform = 'translate(0, 0) scale(1)'
    container.appendChild(particle)

    // 随机方向与距离（15~40px）贴近demo
    const angle = Math.random() * 360
    const distance = Math.random() * 25 + 15
    const jitter = 0 // demo未加抖动
    const translateX = distance * Math.cos((angle * Math.PI) / 180)
    const translateY = distance * Math.sin((angle * Math.PI) / 180)
    const delay = 10 // 轻微延时，贴合demo
    const endScale = 0.1
    const endRotate = 0

    // 启动动画
    requestAnimationFrame(() => {
      setTimeout(() => {
        particle.style.transform = `translate(${translateX + jitter}px, ${translateY + jitter}px) scale(${endScale}) rotate(${endRotate}deg)`
        particle.style.opacity = '0'
      }, delay)
    })

    // 清理
    particle.addEventListener(
      'transitionend',
      () => {
        particle.remove()
      },
      { once: true }
    )
    // 兜底清理
    setTimeout(() => particle.remove(), 800)
  }
}

// 打字机效果：处理字符队列
const processTypewriterQueue = () => {
  if (typewriterQueue.value.length === 0) {
    if (typewriterTimer.value) {
      clearInterval(typewriterTimer.value)
      typewriterTimer.value = null
    }
    // 处理剩余的pending chunks
    if (pendingChunks.value) {
      const chars = pendingChunks.value.split('')
      pendingChunks.value = ''
      typewriterQueue.value.push(...chars)
      startTypewriter()
    } else if (!isGeneratingSQL.value) {
      // 如果生成完成且队列为空，滚动到底部
      scrollToBottom()
    }
    return
  }

  const char = typewriterQueue.value.shift()
  if (char) {
    jsonToSqlOutput.value += char
    // 非空白字符触发粒子飞溅
    if (char !== '\n' && char !== ' ' && char !== '\t') {
      launchCharacterSplash()
    }
    // 每打印几个字符滚动一次，避免频繁滚动
    if (jsonToSqlOutput.value.length % 10 === 0) {
      scrollToBottom()
    }
  }
}

// 启动打字机效果
const startTypewriter = () => {
  if (typewriterTimer.value) {
    return // 已经在运行
  }
  typewriterTimer.value = window.setInterval(() => {
    processTypewriterQueue()
  }, 25) // 每1毫秒打印一个字符，最快匀速输出
}

// 停止打字机效果
const stopTypewriter = () => {
  if (typewriterTimer.value) {
    clearInterval(typewriterTimer.value)
    typewriterTimer.value = null
  }
  // 处理剩余的队列
  while (typewriterQueue.value.length > 0) {
    const char = typewriterQueue.value.shift()
    if (char) {
      jsonToSqlOutput.value += char
    }
  }
  // 处理剩余的pending chunks
  if (pendingChunks.value) {
    jsonToSqlOutput.value += pendingChunks.value
    pendingChunks.value = ''
  }
  scrollToBottom()
}

// 添加字符到打字机队列
const addToTypewriterQueue = (chunk: string) => {
  if (!chunk) return
  
  // 将chunk拆分成单个字符
  const chars = chunk.split('')
  typewriterQueue.value.push(...chars)
  
  // 如果打字机没有运行，启动它
  if (!typewriterTimer.value) {
    startTypewriter()
  }
}



// 清空SQL
const handleClearSQL = () => {
  stopTypewriter()
  jsonToSqlInput.value = ''
  jsonToSqlOutput.value = ''
  sqlGenerated.value = false
  typewriterQueue.value = []
  pendingChunks.value = ''
  // 清理残留粒子
  if (sqlOutputContainerRef.value) {
    sqlOutputContainerRef.value.querySelectorAll('.particle').forEach(p => p.remove())
  }
}

// 关闭对话框
const handleCloseJsonToSqlDialog = () => {
  stopTypewriter()
  jsonToSqlDialogVisible.value = false
}

// 复制SQL
const handleCopySQL = async () => {
  if (!jsonToSqlOutput.value) return
  
  const success = await copyToClipboard(jsonToSqlOutput.value)
  if (success) {
    ElMessage.success('SQL已复制到剪贴板')
  } else {
    ElMessage.error('复制失败，请手动复制')
  }
}

// 生成SQL
const handleGenerateSQL = async () => {
  if (!jsonToSqlInput.value) {
    ElMessage.warning('请输入JSON数据')
    return
  }

  try {
    JSON.parse(jsonToSqlInput.value)
  } catch (e) {
    ElMessage.error('请输入有效的JSON数据')
    return
  }

  isGeneratingSQL.value = true
  jsonToSqlOutput.value = ''
  sqlGenerated.value = false
  typewriterQueue.value = []
  pendingChunks.value = ''
  stopTypewriter()

  try {
    await generateSparkSQLStream(jsonToSqlInput.value, (chunk) => {
      // 将接收到的chunk添加到打字机队列
      addToTypewriterQueue(chunk)
    })
    
    // 等待打字机队列处理完成
    await new Promise<void>((resolve) => {
      const checkQueue = () => {
        if (typewriterQueue.value.length === 0 && !typewriterTimer.value) {
          resolve()
        } else {
          setTimeout(checkQueue, 100)
        }
      }
      checkQueue()
    })
    
    sqlGenerated.value = true
    ElMessage.success('SQL生成成功')
  } catch (error) {
    console.error('Generate SQL failed:', error)
    stopTypewriter()
    ElMessage.error('生成SQL失败，请重试')
    jsonToSqlOutput.value = `Error: ${error instanceof Error ? error.message : String(error)}`
  } finally {
    isGeneratingSQL.value = false
  }
}

// 搜索表单
const searchForm = ref({
  doc_name: '',
  docid: ''
})

// 表格数据
const tableData = ref<DocRecord[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)
const loading = ref(false)

// 状态控制
const createDialogVisible = ref(false)
const creating = ref(false)
const sheetDialogVisible = ref(false)
const sheetLoading = ref(false)
const currentDocName = ref('')
const sheetList = ref<SheetInfo[]>([])
const rowLoadingMap = ref(new Map<number, boolean>())

// Sheet搜索和分页相关
const sheetSearchKeyword = ref('')
const sheetCurrentPage = ref(1)
const sheetPageSize = ref(10)

// 过滤后的Sheet列表
const filteredSheetList = computed(() => {
  if (!sheetSearchKeyword.value.trim()) {
    return sheetList.value
  }
  const keyword = sheetSearchKeyword.value.trim().toLowerCase()
  return sheetList.value.filter(sheet => {
    const sheetId = (sheet.sheetId || '').toLowerCase()
    const title = (sheet.title || '').toLowerCase()
    return sheetId.includes(keyword) || title.includes(keyword)
  })
})

// 分页后的Sheet列表
const paginatedSheetList = computed(() => {
  const start = (sheetCurrentPage.value - 1) * sheetPageSize.value
  const end = start + sheetPageSize.value
  return filteredSheetList.value.slice(start, end)
})

// Sheet搜索处理
const handleSheetSearch = () => {
  sheetCurrentPage.value = 1 // 搜索时重置到第一页
}

// Sheet分页处理
const handleSheetSizeChange = (val: number) => {
  sheetPageSize.value = val
  sheetCurrentPage.value = 1
}

const handleSheetCurrentChange = (val: number) => {
  sheetCurrentPage.value = val
}

// 查看JSON相关
const jsonDialogVisible = ref(false)
const currentJsonText = ref('')
const currentJsonRow = ref<DocRecord | null>(null)


// 格式化JSON文本
const formattedJsonText = computed(() => {
  if (!currentJsonText.value) return ''
  try {
    // 尝试解析并重新格式化JSON
    const parsed = JSON.parse(currentJsonText.value)
    return JSON.stringify(parsed, null, 2)
  } catch (e) {
    // 如果解析失败，返回原始文本
    return currentJsonText.value
  }
})

// 初始化
onMounted(() => {
  loadData()
})

onUnmounted(() => {
  stopTypewriter()
})

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value,
      doc_name: searchForm.value.doc_name || undefined,
      docid: searchForm.value.docid || undefined,
      authToken: AUTH_TOKEN
    }
    const res = await getDocList(params)
    if (res) {
      tableData.value = res.data
      total.value = res.meta.count
    } else {
      ElMessage.error('加载失败')
    }
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1
  loadData()
}

const handleReset = () => {
  searchForm.value = {
    doc_name: '',
    docid: ''
  }
  handleSearch()
}

// 手机号搜索逻辑
const handleMobileSearch = (query: string) => {
  if (query) {
    if (mobileSearchDebounceTimer.value) {
      clearTimeout(mobileSearchDebounceTimer.value)
    }
    mobileSearchLoading.value = true
    mobileSearchDebounceTimer.value = window.setTimeout(async () => {
      try {
        mobileOptions.value = [{ value: query, label: query }]
        await queryUserIdByMobile(query)
      } finally {
        mobileSearchLoading.value = false
      }
    }, 500)
  } else {
    mobileOptions.value = []
  }
}

const queryUserIdByMobile = async (mobile: string) => {
  try {
    const token = await getAccessToken(CORPID, CORPSECRET)
    if (!token) {
      mobileToUserIdMap.value[mobile] = '获取token失败'
      return
    }
    const response = await getUserIdByMobile(token, mobile) as GetUserIdByMobileResponse | null
    if (response && response.errcode === 0 && response.userid) {
      mobileToUserIdMap.value[mobile] = response.userid
    } else {
      mobileToUserIdMap.value[mobile] = '未找到用户'
    }
  } catch (error) {
    console.error('查询UserID失败', error)
    mobileToUserIdMap.value[mobile] = '查询失败'
  }
}

const handleMobileChange = (mobiles: string[]) => {
  mobiles.forEach(mobile => {
    if (!mobileToUserIdMap.value[mobile]) {
      queryUserIdByMobile(mobile)
    }
  })
}

// 创建文档
const handleCreate = async () => {
  if (!createForm.value.doc_name) {
    ElMessage.warning('请输入表格名称')
    return
  }
  if (createForm.value.admin_mobiles.length === 0) {
    ElMessage.warning('请至少选择一个管理员')
    return
  }

  const invalidMobiles = createForm.value.admin_mobiles.filter(m => 
    !mobileToUserIdMap.value[m] || 
    mobileToUserIdMap.value[m] === '未找到用户' || 
    mobileToUserIdMap.value[m] === '查询失败'
  )
  
  if (invalidMobiles.length > 0) {
    ElMessage.warning(`以下手机号未找到对应的企业微信用户: ${invalidMobiles.join(', ')}`)
    return
  }

  creating.value = true
  try {
    const token = await getAccessToken(CORPID, CORPSECRET)
    if (!token) {
      ElMessage.error('获取访问令牌失败')
      return
    }
    const adminUserIds = createForm.value.admin_mobiles.map(m => mobileToUserIdMap.value[m])
    const docInfo = await createWechatWorkDoc(token, {
      doc_name: createForm.value.doc_name,
      doc_type: 10,
      admin_users: adminUserIds
    })
    
    if (docInfo && docInfo.errcode === 0 && docInfo.docid) {
      // 直接将API返回的结果JSON写入，不添加其他额外字段
      const saveRes = await saveDocRecord(createForm.value.doc_name, docInfo, AUTH_TOKEN)
      if (saveRes) {
        ElMessage.success('创建成功')
        createDialogVisible.value = false
        loadData()
        createForm.value.doc_name = ''
        createForm.value.admin_mobiles = []
        mobileOptions.value = []
        mobileToUserIdMap.value = {}
      } else {
        ElMessage.error('保存记录失败')
      }
    } else {
      ElMessage.error(docInfo?.errmsg || '创建文档失败')
    }
  } catch (error) {
    console.error(error)
    ElMessage.error('创建失败: ' + (error instanceof Error ? error.message : String(error)))
  } finally {
    creating.value = false
  }
}

// 从table_json中提取docid
const getDocidFromTableJson = (row: DocRecord): string => {
  if (row.table_json) {
    try {
      const jsonData = typeof row.table_json === 'string' 
        ? JSON.parse(row.table_json) 
        : row.table_json
      if (jsonData && jsonData.docid && typeof jsonData.docid === 'string') {
        return jsonData.docid as string
      }
    } catch (e) {
      console.error('解析table_json失败:', e)
    }
  }
  // 如果从table_json中无法获取，则使用row.docid作为后备
  const fallbackDocid = (row.docid && typeof row.docid === 'string') ? row.docid : ''
  return fallbackDocid as string
}

// 查看Sheet列表
const handleViewSheets = async (row: DocRecord) => {
  currentDocName.value = row.doc_name || ''
  sheetDialogVisible.value = true
  sheetList.value = []
  sheetLoading.value = true
  // 重置搜索和分页状态
  sheetSearchKeyword.value = ''
  sheetCurrentPage.value = 1
  sheetPageSize.value = 10
  if (row.id) {
    rowLoadingMap.value.set(row.id, true)
  }

  try {
    const token = await getAccessToken(CORPID, CORPSECRET)
    // 从table_json中获取docid
    const docid = getDocidFromTableJson(row)
    if (!docid || docid.trim() === '') {
      ElMessage.error('无法从表格JSON中获取docid')
      return
    }
    // 类型断言：经过上面的检查，docid一定是非空字符串
    // @ts-expect-error - getDocidFromTableJson返回string，但TypeScript推断为string|null
    const response = await getSmartsheetSheet(token, docid)
    if (response && response.errcode === 0 && response.sheet_list) {
      sheetList.value = response.sheet_list.map((sheet: any) => ({
        sheet_id: sheet.sheet_id,
        title: sheet.title,
        sheetId: sheet.sheet_id,
        rowCount: sheet.row_count || 0,
        columnCount: sheet.column_count || 0
      }))
    } else {
      ElMessage.error(response?.errmsg || '获取Sheet列表失败')
    }
  } catch (error) {
    ElMessage.error('获取Sheet列表失败: ' + (error instanceof Error ? error.message : String(error)))
  } finally {
    sheetLoading.value = false
    if (row.id) {
      rowLoadingMap.value.set(row.id, false)
    }
  }
}

// 分页处理
const handleSizeChange = (val: number) => {
  pageSize.value = val
  loadData()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadData()
}

// 格式化时间
const formatDate = (dateStr: string) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

// 获取表格JSON文本
const getTableJsonText = (row: DocRecord) => {
  if (row.table_json) {
    try {
      return typeof row.table_json === 'string' ? row.table_json : JSON.stringify(row.table_json, null, 2)
    } catch (e) {
      return JSON.stringify({
        docid: row.docid,
        name: row.doc_name,
        spaceid: row.spaceid,
        url: row.url
      }, null, 2)
    }
  }
  return JSON.stringify({
    docid: row.docid,
    name: row.doc_name,
    spaceid: row.spaceid,
    url: row.url
  }, null, 2)
}

// 查看JSON
const handleViewTableJson = (row: DocRecord) => {
  currentJsonRow.value = row
  currentJsonText.value = getTableJsonText(row)
  jsonDialogVisible.value = true
}

// 复制JSON
const handleCopyJson = async () => {
  const success = await copyToClipboard(currentJsonText.value)
  if (success) {
    ElMessage.success('JSON已复制到剪贴板')
  } else {
    ElMessage.error('复制失败')
  }
}

// 修改管理员 - 手机号搜索
const handleModifyAdminMobileSearch = (query: string) => {
  if (query) {
    if (modifyAdminMobileSearchDebounceTimer.value) {
      clearTimeout(modifyAdminMobileSearchDebounceTimer.value)
    }
    modifyAdminMobileSearchLoading.value = true
    modifyAdminMobileSearchDebounceTimer.value = window.setTimeout(async () => {
      try {
        modifyAdminMobileOptions.value = [{ value: query, label: query }]
        await queryModifyAdminUserIdByMobile(query)
      } finally {
        modifyAdminMobileSearchLoading.value = false
      }
    }, 500)
  } else {
    modifyAdminMobileOptions.value = []
  }
}

// 修改管理员 - 查询UserId
const queryModifyAdminUserIdByMobile = async (mobile: string) => {
  try {
    const token = await getAccessToken(CORPID, CORPSECRET)
    if (!token) {
      modifyAdminMobileToUserIdMap.value[mobile] = '获取token失败'
      return
    }
    const response = await getUserIdByMobile(token, mobile) as GetUserIdByMobileResponse | null
    if (response && response.errcode === 0 && response.userid) {
      modifyAdminMobileToUserIdMap.value[mobile] = response.userid
    } else {
      modifyAdminMobileToUserIdMap.value[mobile] = '未找到用户'
    }
  } catch (error) {
    console.error('查询UserID失败', error)
    modifyAdminMobileToUserIdMap.value[mobile] = '查询失败'
  }
}

// 修改管理员 - 手机号变化
const handleModifyAdminMobileChange = (mobiles: string[]) => {
  mobiles.forEach(mobile => {
    if (!modifyAdminMobileToUserIdMap.value[mobile]) {
      queryModifyAdminUserIdByMobile(mobile)
    }
  })
}

// 打开修改管理员对话框
const handleModifyAdmin = (row: DocRecord) => {
  currentModifyDoc.value = row
  currentModifyDocName.value = row.doc_name || ''
  modifyAdminDialogVisible.value = true
  
  modifyAdminForm.value.admin_mobiles = []
  modifyAdminMobileOptions.value = []
  modifyAdminMobileToUserIdMap.value = {}
}

// 取消修改管理员
const handleCancelModifyAdmin = () => {
  modifyAdminDialogVisible.value = false
}

// 确认修改管理员
const handleConfirmModifyAdmin = async () => {
  if (!currentModifyDoc.value) return
  
  if (modifyAdminForm.value.admin_mobiles.length === 0) {
    ElMessage.warning('请至少选择一个管理员')
    return
  }

  const invalidMobiles = modifyAdminForm.value.admin_mobiles.filter(m => 
    !modifyAdminMobileToUserIdMap.value[m] || 
    modifyAdminMobileToUserIdMap.value[m] === '未找到用户' || 
    modifyAdminMobileToUserIdMap.value[m] === '查询失败'
  )
  
  if (invalidMobiles.length > 0) {
    ElMessage.warning(`以下手机号未找到对应的企业微信用户: ${invalidMobiles.join(', ')}`)
    return
  }

  modifyingAdmin.value = true
  try {
    const token = await getAccessToken(CORPID, CORPSECRET)
    const adminUserIds = modifyAdminForm.value.admin_mobiles.map(m => modifyAdminMobileToUserIdMap.value[m])
    
    // 从table_json中获取docid
    const docid = getDocidFromTableJson(currentModifyDoc.value)
    if (!docid || docid.trim() === '') {
      ElMessage.error('无法从表格JSON中获取docid')
      modifyingAdmin.value = false
      return
    }
    // 类型断言：经过上面的检查，docid一定是非空字符串
    // @ts-expect-error - getDocidFromTableJson返回string，但TypeScript推断为string|null
    const response = await modifyDocMember(token, docid, adminUserIds)
    
    if (response && response.errcode === 0) {
      ElMessage.success('修改管理员成功')
      modifyAdminDialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(response?.errmsg || '修改管理员失败')
    }
  } catch (error) {
    console.error(error)
    ElMessage.error('修改失败: ' + (error instanceof Error ? error.message : String(error)))
  } finally {
    modifyingAdmin.value = false
  }
}
</script>

<style scoped>
.wechat-doc-page {
  width: 100%;
  align-self: flex-start;
}

.page-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.header-section {
  margin-bottom: 20px;
  background: #fff;
  padding: 20px;
  border-radius: 4px;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.04);
}

.header-title {
  margin: 0 0 20px 0;
  font-size: 24px;
  color: #303133;
  text-align: center;
}

.search-section {
  display: flex;
  align-items: center;
}

.button-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.table-section {
  width: 100%;
}

.table-container {
  background: #fff;
  padding: 20px;
  border-radius: 4px;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.04);
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.mobile-userid-info {
  margin-top: 10px;
  font-size: 12px;
  color: #606266;
  background-color: #fafafa;
  padding: 8px;
  border-radius: 4px;
}

.mobile-item {
  margin-bottom: 4px;
}

.mobile-item:last-child {
  margin-bottom: 0;
}

.userid-info {
  color: #67c23a;
  font-weight: bold;
}

.loading-info {
  color: #e6a23c;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.json-container {
  position: relative;
}

.json-content {
  background-color: #fafafa;
  color: #303133;
  padding: 20px;
  border-radius: 4px;
  max-height: 500px;
  overflow: auto;
  white-space: pre;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.8;
  margin: 0;
  text-align: left;
  border: 1px solid #e4e7ed;
}

.json-content::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.json-content::-webkit-scrollbar-track {
  background: transparent;
  border-radius: 4px;
}

.json-content::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 4px;
}

.json-content::-webkit-scrollbar-thumb:hover {
  background: #909399;
}

.json-content::-webkit-scrollbar-corner {
  background: transparent;
}

.json-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* JSON转SQL表单样式 */
.json-to-sql-form {
  padding: 0;
}

.json-to-sql-form .form-item-title :deep(.el-form-item__label) {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid #e4e7ed;
}

.json-to-sql-form .form-item-actions {
  margin-bottom: 20px;
}

.json-input-textarea :deep(.el-textarea__inner) {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  background-color: #fafafa;
  color: #24292e;
  font-size: 14px;
  line-height: 1.5;
  height: 120px;
  resize: none;
  border: 1px solid #dcdfe6;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: border-color 0.3s, box-shadow 0.3s;
}

.json-input-textarea :deep(.el-textarea__inner):focus {
  border-color: #409eff;
  box-shadow: 0 2px 12px rgba(64, 158, 255, 0.2);
}

.sql-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-start;
}

.sql-output-container {
  border-radius: 8px;
  overflow: hidden;
  background: #ffffff;
  height: 150px;
  text-align: left;
  border: 1px solid #dcdfe6;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  position: relative;
  width: 100%;
  box-sizing: border-box;
}

.sql-output-content {
  background-color: #ffffff;
  color: #24292e;
  padding: 20px;
  margin: 0;
  /* 始终启用横向滚动，避免鼠标移入时出现滚动条导致布局抖动 */
  overflow-x: auto;
  overflow-y: auto;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.8;
  white-space: pre;
  word-wrap: break-word;
  overflow-wrap: break-word;
  tab-size: 2;
  min-height: 100px;
  text-align: left;
  direction: ltr;
  width: 100%;
  box-sizing: border-box;
  flex: 1;
  scrollbar-gutter: stable;
  padding-right: 20px;
  padding-bottom: 12px;
  margin-bottom: 0;
}

/* DOM 粒子层 */
.sql-output-container {
  position: relative;
}

:deep(.particle) {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  opacity: 1;
  transform: translate(-50%, -50%);
  pointer-events: none;
  transition: transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.5s ease-out;
  z-index: 20;
  will-change: transform, opacity;
}

/* 确保滚动条样式不影响布局 */
.sql-output-content::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

/* 隐藏轴轨 - 完全透明 */
.sql-output-content::-webkit-scrollbar-track {
  background: transparent;
  border-radius: 5px;
}

/* 滚动条滑块 - 默认透明 */
.sql-output-content::-webkit-scrollbar-thumb {
  background: transparent;
  border-radius: 5px;
  border: 2px solid transparent;
  transition: background 0.3s ease;
}

/* 鼠标移入输出框时，显示滑块 */
.sql-output-content:hover::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border: 2px solid transparent;
}

/* 鼠标移入滑块时，加深颜色 */
.sql-output-content:hover::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
  border: 2px solid transparent;
}

/* 隐藏角落 */
.sql-output-content::-webkit-scrollbar-corner {
  background: transparent;
}

/* 确保highlight.js样式正确应用 */
.sql-output-content.hljs {
  background-color: #ffffff;
  color: #24292e;
}

/* 浅色主题下的语法高亮颜色 - 使用浅色调 */
.sql-output-content :deep(.hljs-keyword) {
  color: #9333ea;
  font-weight: 600;
}

.sql-output-content :deep(.hljs-string) {
  color: #0ea5e9;
}

.sql-output-content :deep(.hljs-function) {
  color: #a855f7;
}

.sql-output-content :deep(.hljs-built_in) {
  color: #f59e0b;
}

.sql-output-content :deep(.hljs-comment) {
  color: #94a3b8;
  font-style: italic;
}

.sql-output-content :deep(.hljs-number) {
  color: #06b6d4;
}

.sql-output-content :deep(.hljs-operator) {
  color: #ec4899;
}

.sql-output-content :deep(.hljs-title) {
  color: #8b5cf6;
}

.sql-output-content :deep(.hljs-attr) {
  color: #3b82f6;
}

/* AI魔法风格渐变按钮 */
:deep(.ai-magic-button) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%) !important;
  border: none !important;
  color: #ffffff !important;
  font-weight: 600;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

:deep(.ai-magic-button):hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.6);
  background: linear-gradient(135deg, #764ba2 0%, #667eea 50%, #f093fb 100%) !important;
}

:deep(.ai-magic-button):active {
  transform: translateY(1px);
  box-shadow: 0 2px 10px rgba(102, 126, 234, 0.3);
}

/* 辅助按钮 - 浅色AI魔法风格 */
:deep(.ai-magic-button-secondary) {
  background: #ffffff !important;
  border: 1px solid #e0e0e0 !important;
  color: #667eea !important;
  font-weight: 600;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  z-index: 1;
}

:deep(.ai-magic-button-secondary)::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  opacity: 0;
  z-index: -1;
  transition: opacity 0.3s ease;
}

:deep(.ai-magic-button-secondary):hover {
  color: #ffffff !important;
  border-color: transparent !important;
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

:deep(.ai-magic-button-secondary):hover::before {
  opacity: 1;
}

.sheet-search-section {
  margin-bottom: 16px;
}

.sheet-pagination-container {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

/* 彩虹飞溅效果 */
:deep(.rainbow-splash) {
  display: inline-block;
  background: linear-gradient(
    90deg,
    #ff0000 0%,
    #ff7f00 14.28%,
    #ffff00 28.56%,
    #00ff00 42.84%,
    #0000ff 57.12%,
    #4b0082 71.4%,
    #9400d3 85.68%,
    #ff0000 100%
  );
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: rainbow-flow 1s linear infinite;
  font-weight: 700;
  position: relative;
  filter: drop-shadow(0 0 3px rgba(255, 0, 0, 0.6));
}

:deep(.rainbow-cursor) {
  display: inline-block;
  width: 0;
  height: 1.1em;
  border-right: 2px solid #a7f3d0;
  animation: blink-cursor 0.7s step-end infinite;
  vertical-align: bottom;
  margin-left: 1px;
  box-sizing: content-box;
}

/* 彩虹流动动画 */
@keyframes rainbow-flow {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 300% 50%;
  }
}

/* 光标闪烁动画 */
@keyframes blink-cursor {
  0%, 50% {
    opacity: 1;
  }
  51%, 100% {
    opacity: 0.3;
  }
}

/* 禁用状态的输入框样式 */
.json-input-textarea :deep(.el-textarea__inner) {
  transition: all 0.3s ease;
}

.json-input-textarea :deep(.el-textarea__inner:disabled) {
  background-color: #fafafa;
  color: #909399;
  cursor: not-allowed;
  opacity: 0.7;
}

</style>

