// 影刀 API 服务

const YINGDAO_BASE_URL = 'https://api.yingdao.com'
const ACCESS_KEY_ID = 't4Y97xyTMSj0CsdJ@platform'
const ACCESS_KEY_SECRET = 'KVFtTgHBkU6GayQEup13e2CrJb9qYN05'

export interface YingdaoTokenResponse {
  data: {
    accessToken: string
    expiresIn: number
  }
  code: number
  success: boolean
  requestId: string
}

export interface YingdaoJobListRequest {
  robotClientUuid?: string
  scheduleUuid?: string
  statusList?: string[]
  robotUuid?: string
  triggerTimeBegin?: string // 格式: "yyyy-MM-dd HH:mm:ss"
  triggerTimeEnd?: string // 格式: "yyyy-MM-dd HH:mm:ss"
  cursorId?: number
  cursorDirection: 'pre' | 'next' // 必填
  size: number // 必填，最小1，最大100，默认20
  queryApi?: boolean
}

export interface YingdaoJobItem {
  id: number
  jobUuid: string
  taskName: string
  status: string
  triggerTime: string
  startTime?: string
  endTime?: string
  robotUuid: string
  robotName: string
  remark?: string
  robotClientUuid?: string
  robotClientName?: string
}

export interface YingdaoJobListResponse {
  data: {
    hasData: boolean
    nextId: number
    preId: number
    cursorDirection: 'pre' | 'next'
    dataList: YingdaoJobItem[]
  }
  code: number
  success: boolean
  msg?: string
}

// Token缓存
let cachedToken: string | null = null
let tokenExpireTime: number = 0

/**
 * 获取影刀访问Token
 * @returns Promise<string> 返回accessToken
 */
export async function getYingdaoToken(): Promise<string> {
  // 检查缓存的token是否还有效
  if (cachedToken && Date.now() < tokenExpireTime) {
    return cachedToken
  }

  try {
    const url = `${YINGDAO_BASE_URL}/oapi/token/v2/token/create?accessKeyId=${ACCESS_KEY_ID}&accessKeySecret=${ACCESS_KEY_SECRET}`
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`获取Token失败: ${response.status} - ${response.statusText}`)
    }

    const data: YingdaoTokenResponse = await response.json()
    
    if (data.success && data.data && data.data.accessToken) {
      // 缓存token，提前5分钟过期
      cachedToken = data.data.accessToken
      const expiresIn = data.data.expiresIn || 3600
      tokenExpireTime = Date.now() + (expiresIn - 300) * 1000 // 提前5分钟过期
      
      return data.data.accessToken
    } else {
      throw new Error(`获取Token失败: ${data.code || '未知错误'}`)
    }
  } catch (error) {
    console.error('获取影刀Token失败:', error)
    throw error
  }
}

/**
 * 获取调度运行记录列表
 * @param params 查询参数
 * @returns Promise<YingdaoJobListResponse> 返回任务列表
 */
export async function getYingdaoJobList(
  params: YingdaoJobListRequest
): Promise<YingdaoJobListResponse> {
  try {
    const token = await getYingdaoToken()
    
    const url = `${YINGDAO_BASE_URL}/oapi/dispatch/v2/job/list`
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(params)
    })

    if (!response.ok) {
      throw new Error(`获取任务列表失败: ${response.status} - ${response.statusText}`)
    }

    const data: YingdaoJobListResponse = await response.json()
    
    if (!data.success) {
      throw new Error(`获取任务列表失败: ${data.msg || data.code || '未知错误'}`)
    }
    
    return data
  } catch (error) {
    console.error('获取影刀任务列表失败:', error)
    throw error
  }
}

