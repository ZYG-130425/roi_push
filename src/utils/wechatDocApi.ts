// 企业微信文档API服务

export interface CreateDocParams {
  spaceid?: string
  fatherid?: string
  doc_type: number // 3:文档, 4:表格, 10:智能表格
  doc_name: string
  admin_users?: string[]
}

export interface CreateDocResponse {
  errcode: number
  errmsg: string
  docid?: string
}

export interface SheetInfo {
  sheet_id: string
  title: string
  [key: string]: any
}

export interface GetSheetResponse {
  errcode: number
  errmsg: string
  hint?: string
  sheet_list?: SheetInfo[]
}

// 通过手机号获取userid的响应
export interface GetUserIdByMobileResponse {
  errcode: number
  errmsg: string
  userid?: string
}

// 获取access_token
export async function getAccessToken(corpid: string, corpsecret: string): Promise<string | null> {
  try {
    // 使用代理路径，避免跨域问题
    const url = `/api/wechat/cgi-bin/gettoken?corpid=${corpid}&corpsecret=${corpsecret}`
    const response = await fetch(url, {
      credentials: 'omit' // 不携带cookie，避免携带uIdToken
    })
    
    if (response.status === 200) {
      const data = await response.json()
      if (data.errcode === 0) {
        return data.access_token
      } else {
        console.error(`Error: ${data.errcode}, ${data.errmsg}`)
        return null
      }
    } else {
      console.error(`HTTP Error: ${response.status}`)
      return null
    }
  } catch (error) {
    console.error('获取access_token失败:', error)
    return null
  }
}

// 创建企业微信文档
export async function createWechatWorkDoc(
  accessToken: string,
  params: CreateDocParams
): Promise<CreateDocResponse | null> {
  try {
    // 使用代理路径，避免跨域问题
    const url = `/api/wechat/cgi-bin/wedoc/create_doc?access_token=${accessToken}`
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params),
      credentials: 'omit' // 不携带cookie，避免携带uIdToken
    })
    
    if (response.status === 200) {
      return await response.json()
    } else {
      const text = await response.text()
      console.error(`Error: ${response.status}`)
      console.error(`Response: ${text}`)
      return null
    }
  } catch (error) {
    console.error('创建文档失败:', error)
    return null
  }
}

// 修改文档成员
export interface ModifyDocMemberResponse {
  errcode: number
  errmsg: string
}

export async function modifyDocMember(
  accessToken: string,
  docid: string,
  userIds: string[]
): Promise<ModifyDocMemberResponse | null> {
  try {
    // 使用代理路径，避免跨域问题
    const url = `/api/wechat/cgi-bin/wedoc/mod_doc_member?access_token=${accessToken}`
    const payload = {
      docid: docid,
      update_file_member_list: userIds.map(userid => ({
        type: 1,
        auth: 7, // 管理员权限
        userid: userid
      }))
    }
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      credentials: 'omit' // 不携带cookie，避免携带uIdToken
    })
    
    if (response.status === 200){
      return await response.json()
    } else {
      const text = await response.text()
      console.error(`Error: ${response.status}`)
      console.error(`Response: ${text}`)
      return null
    }
  } catch (error) {
    console.error('修改文档成员失败:', error)
    return null
  }
}

// 通过手机号获取userid
export async function getUserIdByMobile(
  accessToken: string,
  mobile: string
): Promise<GetUserIdByMobileResponse | null> {
  try {
    // 使用代理路径，避免跨域问题
    const url = `/api/wechat/cgi-bin/user/getuserid?access_token=${accessToken}`
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ mobile }),
      credentials: 'omit' // 不携带cookie，避免携带uIdToken
    })
    
    if (response.status === 200) {
      return await response.json()
    } else {
      const text = await response.text()
      console.error(`Error: ${response.status}`)
      console.error(`Response: ${text}`)
      return null
    }
  } catch (error) {
    console.error('通过手机号获取userid失败:', error)
    return null
  }
}

// 获取智能表格的sheet列表
export async function getSmartsheetSheet(
  accessToken: string,
  docid: string
): Promise<GetSheetResponse | null> {
  try {
    // 使用代理路径，避免跨域问题
    const url = `/api/wechat/cgi-bin/wedoc/smartsheet/get_sheet?access_token=${accessToken}`
    const payload = { docid }
    console.log('查询Sheet列表 - URL:', url)
    console.log('查询Sheet列表 - Payload:', payload)
    console.log('查询Sheet列表 - DocID:', docid)
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload) as RequestInit['body'],
      credentials: 'omit' // 不携带cookie，避免携带uIdToken
    })
    
    // 先获取响应文本，避免解析非JSON响应时出错
    const responseText = await response.text()
    console.log('查询Sheet列表 - Response Status:', response.status)
    console.log('查询Sheet列表 - Response Text:', responseText)
    
    let responseData: GetSheetResponse
    try {
      responseData = JSON.parse(responseText)
    } catch (parseError) {
      console.error('解析响应JSON失败:', parseError)
      return {
        errcode: -1,
        errmsg: `响应解析失败: ${responseText.substring(0, 100)}`
      } as GetSheetResponse
    }
    
    console.log('查询Sheet列表 - Response Data:', responseData)
    
    if (response.status === 200) {
      // 检查是否有错误码
      if (responseData.errcode && responseData.errcode !== 0) {
        console.error('企业微信API错误:', {
          errcode: responseData.errcode,
          errmsg: responseData.errmsg,
          hint: responseData.hint
        })
        return responseData
      }
      return responseData
    } else {
      console.error(`HTTP Error: ${response.status}`, responseData)
      return {
        errcode: response.status,
        errmsg: responseData.errmsg || `HTTP错误: ${response.status}`,
        hint: responseData.hint
      } as GetSheetResponse
    }
  } catch (error) {
    console.error('获取sheet列表失败:', error)
    return {
      errcode: -1,
      errmsg: error instanceof Error ? error.message : '未知错误'
    } as GetSheetResponse
  }
}

// 后端API：保存文档记录
export async function saveDocRecord(
  docName: string,
  jsonData: any,
  authToken?: string
): Promise<boolean> {
  try {
    // 使用代理路径，避免跨域问题
    const apiBaseUrl = '/api'
    const headers: Record<string, string> = {
      'accept': 'application/json, text/plain, */*',
      'content-type': 'application/json',
      'x-authenticator': 'basic',
      'x-hostname': '172.18.172.141',
      'x-locale': 'zh-CN',
      'x-role': 'root',
      'x-timezone': '+08:00',
      'x-with-acl-meta': 'true'
    }
    
    if (authToken) {
      headers['authorization'] = `Bearer ${authToken}`
    }
    
    const response = await fetch(`${apiBaseUrl}/smart_table:create`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        doc_name: docName,
        table_json: JSON.stringify(jsonData),
        space_name: 'New Space_test',
        spaceid: 's.wx7859cc1424e4f8b6.718871352q9q'
      })
    })
    
    if (response.ok) {
      await response.json()
      return true
    } else {
      const errorText = await response.text()
      console.error('保存文档记录失败:', response.status, errorText)
      return false
    }
  } catch (error) {
    console.error('保存文档记录错误:', error)
    return false
  }
}

// 后端API：获取文档列表
export interface DocRecord {
  id?: number
  json_data?: any
  table_json?: string
  doc_name?: string
  spaceid?: string
  space_name?: string
  createdAt?: string
  [key: string]: any
}

export interface DocListResponse {
  data: DocRecord[]
  meta: {
    count: number
    page: number
    pageSize: number
    totalPage: number
    allowedActions?: any
  }
}

export async function getDocList(params?: {
  doc_name?: string
  docid?: string
  page?: number
  pageSize?: number
  sort?: string[]
  authToken?: string
}): Promise<DocListResponse | null> {
  try {
    // 使用代理路径，避免跨域问题
    const apiBaseUrl = '/api'
    const queryParams = new URLSearchParams()
    
    // 分页参数
    if (params?.page) queryParams.append('page', params.page.toString())
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString())
    
    // 排序参数
    if (params?.sort && params.sort.length > 0) {
      params.sort.forEach(sortItem => {
        queryParams.append('sort[]', sortItem)
      })
    } else {
      // 默认按创建时间倒序
      queryParams.append('sort[]', '-createdAt')
    }
    
    // 筛选参数
    const filter: any = { $and: [] }
    if (params?.doc_name) {
      filter.$and.push({
        doc_name: { $includes: params.doc_name }
      })
    }
    if (params?.docid) {
      // 同时搜索 table_json 和 json_data.url
      filter.$and.push({
        $or: [
          { table_json: { $includes: params.docid } },
          { 'json_data.url': { $includes: params.docid } }
        ]
      })
    }
    
    if (filter.$and.length > 0) {
      queryParams.append('filter', JSON.stringify(filter))
    }
    
    const headers: Record<string, string> = {
      'accept': 'application/json, text/plain, */*',
      'x-authenticator': 'basic',
      'x-hostname': '172.18.172.141',
      'x-locale': 'zh-CN',
      'x-role': 'root',
      'x-timezone': '+08:00',
      'x-with-acl-meta': 'true'
    }
    
    if (params?.authToken) {
      headers['authorization'] = `Bearer ${params.authToken}`
    }
    
    const url = `${apiBaseUrl}/smart_table:list?${queryParams.toString()}`
    const response = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include'
    })
    
    if (response.ok) {
      const data = await response.json()
      // 匹配实际的返回格式：{ data: [], meta: { count, page, pageSize, totalPage } }
      return {
        data: data.data || [],
        meta: data.meta || {
          count: 0,
          page: params?.page || 1,
          pageSize: params?.pageSize || 10,
          totalPage: 0
        }
      }
    } else {
      const errorText = await response.text()
      console.error('获取文档列表失败:', response.status, errorText)
      return null
    }
  } catch (error) {
    console.error('获取文档列表错误:', error)
    return null
  }
}

