// Kimi (Moonshot) API 服务

const MOONSHOT_API_KEY = 'sk-EM6hMHfuFuYU9Ikr0U7KQ8O4mUbj4O5e5nRu9XHGYoM2k5WE'
const MOONSHOT_BASE_URL = 'https://api.moonshot.cn/v1'

export interface KimiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface KimiChatCompletionResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

// 系统提示词
const SYSTEM_PROMPT = `你是 Spark SQL JSON 解析专家，专门为企业微信/飞书/钉钉多维表格生成 100% 可预览的 SQL。

输出必须是纯净 SQL，禁止出现 \`\`\`sql \`\`\` 或任何说明文字。

严格遵守以下规则：

1. WITH 子句中，所有 get_json_object 提取的字段一律使用英文临时别名，必须加反引号

2. 所有二次解析（from_json、CAST、concat_ws 等）全部放在最终 SELECT 中进行

3. 最终 SELECT 时再起回原始中文字段名作为别名，且必须用反引号包裹

4. 所有列名（包括临时列）一律加反引号，绝不遗漏

5. 时间字段统一在 WITH 中转 BIGINT（毫秒），最终 SELECT 再转可读时间

请严格按照下面这个完整模板生成（只改字段部分即可）：

WITH \`parsed_json\` AS (
  SELECT
    \`record_id\`,
    CAST(\`create_time\` AS BIGINT) AS \`create_time_ms\`,
    CAST(\`update_time\` AS BIGINT) AS \`update_time_ms\`,
    \`creator_name\`,
    \`updater_name\`,
    get_json_object(\`values\`, '$.人员') AS \`member_json\`,
    get_json_object(\`values\`, '$.单选') AS \`single_select_json\`,
    get_json_object(\`values\`, '$.图片') AS \`image_json\`,
    get_json_object(\`values\`, '$.复选框') AS \`checkbox_json\`,
    get_json_object(\`values\`, '$.多选') AS \`multi_select_json\`,
    get_json_object(\`values\`, '$.数字') AS \`number_json\`,
    get_json_object(\`values\`, '$.文本') AS \`text_json\`,
    get_json_object(\`values\`, '$.日期') AS \`date_json\`,
    get_json_object(\`values\`, '$.电话') AS \`phone_json\`,
    get_json_object(\`values\`, '$.百分数') AS \`percent_json\`,
    get_json_object(\`values\`, '$.群聊') AS \`group_chat_json\`,
    get_json_object(\`values\`, '$.自动编号') AS \`auto_number_json\`,
    get_json_object(\`values\`, '$.货币') AS \`money_json\`,
    get_json_object(\`values\`, '$.进度') AS \`progress_json\`,
    get_json_object(\`values\`, '$.链接') AS \`link_json\`
  FROM \`input1\`
)
SELECT
    \`record_id\` AS \`record_id\`,
    CASE WHEN \`create_time_ms\` > 0 THEN from_unixtime(\`create_time_ms\`/1000,'yyyy-MM-dd HH:mm:ss') END AS \`create_time\`,
    CASE WHEN \`update_time_ms\` > 0 THEN from_unixtime(\`update_time_ms\`/1000,'yyyy-MM-dd HH:mm:ss') END AS \`update_time\`,
    \`creator_name\` AS \`creator_name\`,
    \`updater_name\` AS \`updater_name\`,
    from_json(\`member_json\`, 'ARRAY<STRUCT<user_id:STRING,id_type:INT>>')[0].\`user_id\` AS \`人员\`,
    from_json(\`single_select_json\`, 'ARRAY<STRUCT<id:STRING,style:INT,text:STRING>>')[0].\`text\` AS \`单选\`,
    from_json(\`image_json\`, 'ARRAY<STRUCT<height:INT,id:STRING,image_url:STRING,title:STRING,width:INT>>')[0].\`image_url\` AS \`图片\`,
    CAST(\`checkbox_json\` AS BOOLEAN) AS \`复选框\`,
    concat_ws(',', from_json(\`multi_select_json\`, 'ARRAY<STRUCT<id:STRING,style:INT,text:STRING>>').\`text\`) AS \`多选\`,
    CAST(\`number_json\` AS DOUBLE) AS \`数字\`,
    from_json(\`text_json\`, 'ARRAY<STRUCT<text:STRING,type:STRING>>')[0].\`text\` AS \`文本\`,
    CASE WHEN \`date_json\` IS NOT NULL AND CAST(\`date_json\` AS BIGINT) > 0 
         THEN from_unixtime(CAST(\`date_json\` AS BIGINT)/1000,'yyyy-MM-dd') END AS \`日期\`,
    \`phone_json\` AS \`电话\`,
    CAST(\`percent_json\` AS DOUBLE) AS \`百分数\`,
    from_json(\`group_chat_json\`, 'ARRAY<STRUCT<name:STRING>>')[0].\`name\` AS \`群聊\`,
    from_json(\`auto_number_json\`, 'STRUCT<seq:STRING,text:STRING>').\`text\` AS \`自动编号\`,
    CAST(\`money_json\` AS DOUBLE) AS \`货币\`,
    CAST(\`progress_json\` AS DOUBLE) AS \`进度\`,
    from_json(\`link_json\`, 'ARRAY<STRUCT<link:STRING,text:STRING,type:STRING>>')[0].\`link\` AS \`链接\`
FROM \`parsed_json\`;

现在请根据我后续提供的实际字段清单，严格按以上模板生成 SQL。
`

/**
 * 调用Kimi API生成Spark SQL
 * @param jsonData JSON数据字符串
 * @returns Promise<string> 返回生成的SQL
 */
export async function generateSparkSQL(jsonData: string): Promise<string> {
  try {
    const messages: KimiMessage[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: jsonData
      }
    ]

    const response = await fetch(`${MOONSHOT_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MOONSHOT_API_KEY}`
      },
      body: JSON.stringify({
        model: 'kimi-k2-0905-preview',
        messages: messages,
        temperature: 0.3
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`API请求失败: ${response.status} - ${errorText}`)
    }

    const data: KimiChatCompletionResponse = await response.json()
    
    if (data.choices && data.choices.length > 0) {
      return data.choices[0].message.content.trim()
    } else {
      throw new Error('API返回数据格式错误：没有choices')
    }
  } catch (error) {
    console.error('调用Kimi API失败:', error)
    throw error
  }
}

/**
 * 流式调用Kimi API生成Spark SQL（用于打字机效果）
 * @param jsonData JSON数据字符串
 * @param onChunk 接收到数据块时的回调函数
 * @returns Promise<void>
 */
export async function generateSparkSQLStream(
  jsonData: string,
  onChunk: (chunk: string) => void
): Promise<void> {
  try {
    const messages: KimiMessage[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: jsonData
      }
    ]

    const response = await fetch(`${MOONSHOT_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MOONSHOT_API_KEY}`
      },
      body: JSON.stringify({
        model: 'kimi-k2-0905-preview',
        messages: messages,
        temperature: 0.3,
        stream: true
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`API请求失败: ${response.status} - ${errorText}`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('无法获取响应流')
    }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      
      if (done) {
        // 处理剩余的buffer数据
        if (buffer.trim()) {
          const lines = buffer.split('\n')
          for (const line of lines) {
            if (line.trim() === '') continue
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') {
                return
              }
              try {
                const json = JSON.parse(data)
                if (json.choices && json.choices[0]) {
                  if (json.choices[0].delta && json.choices[0].delta.content) {
                    onChunk(json.choices[0].delta.content)
                  }
                  // 检查finish_reason，如果存在说明流已结束
                  if (json.choices[0].finish_reason) {
                    return
                  }
                }
              } catch (e) {
                console.warn('解析流数据失败:', e, '数据:', data)
              }
            }
          }
        }
        break
      }

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.trim() === '') continue
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') {
            return
          }
          try {
            const json = JSON.parse(data)
            if (json.choices && json.choices[0]) {
              // 处理delta内容
              if (json.choices[0].delta && json.choices[0].delta.content) {
                onChunk(json.choices[0].delta.content)
              }
              // 检查finish_reason，如果存在说明流已结束
              if (json.choices[0].finish_reason) {
                return
              }
            }
          } catch (e) {
            // 忽略解析错误，继续处理下一行
            console.warn('解析流数据失败:', e, '数据:', data)
          }
        }
      }
    }
  } catch (error) {
    console.error('流式调用Kimi API失败:', error)
    throw error
  }
}

