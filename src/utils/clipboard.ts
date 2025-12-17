/**
 * 剪贴板工具函数
 * 兼容企业微信WebView环境，优先使用Clipboard API，降级到execCommand
 */

/**
 * 复制文本到剪贴板
 * @param text 要复制的文本
 * @returns Promise<boolean> 是否复制成功
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) {
    console.warn('复制内容为空')
    return false
  }

  // 方法1: 优先使用现代 Clipboard API（需要HTTPS或localhost）
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (error) {
      console.warn('Clipboard API失败，尝试降级方案:', error)
      // 继续尝试降级方案
    }
  }

  // 方法2: 降级到 execCommand（兼容企业微信WebView）
  try {
    // 创建一个临时的textarea元素
    const textarea = document.createElement('textarea')
    textarea.value = text
    
    // 设置样式，确保元素不可见但可选中
    textarea.style.position = 'fixed'
    textarea.style.left = '0'
    textarea.style.top = '0'
    textarea.style.width = '2em'
    textarea.style.height = '2em'
    textarea.style.padding = '0'
    textarea.style.border = 'none'
    textarea.style.outline = 'none'
    textarea.style.boxShadow = 'none'
    textarea.style.background = 'transparent'
    textarea.style.opacity = '0'
    textarea.style.zIndex = '-1'
    
    // 移除readonly属性，某些环境下需要可编辑才能复制
    // textarea.setAttribute('readonly', 'readonly')
    textarea.setAttribute('aria-hidden', 'true')
    
    // 添加到DOM
    document.body.appendChild(textarea)
    
    // 选中文本 - 兼容不同环境
    textarea.focus()
    textarea.select()
    
    // 对于iOS Safari和企业微信，使用setSelectionRange
    if (navigator.userAgent.match(/ipad|iphone/i) || navigator.userAgent.includes('wxwork')) {
      const range = document.createRange()
      range.selectNodeContents(textarea)
      const selection = window.getSelection()
      if (selection) {
        selection.removeAllRanges()
        selection.addRange(range)
      }
      textarea.setSelectionRange(0, text.length)
    }
    
    // 执行复制命令
    let successful = false
    try {
      successful = document.execCommand('copy')
    } catch (err) {
      console.warn('execCommand执行异常:', err)
    }
    
    // 清理
    document.body.removeChild(textarea)
    
    // 清除选中状态
    if (window.getSelection) {
      const selection = window.getSelection()
      if (selection) {
        selection.removeAllRanges()
      }
    }
    
    if (successful) {
      return true
    } else {
      throw new Error('execCommand copy 返回 false')
    }
  } catch (error) {
    console.error('复制失败:', error)
    return false
  }
}

/**
 * 复制文本到剪贴板（带错误提示）
 * @param text 要复制的文本
 * @param onSuccess 成功回调
 * @param onError 失败回调
 */
export async function copyToClipboardWithFeedback(
  text: string,
  onSuccess?: () => void,
  onError?: (error: Error) => void
): Promise<void> {
  const success = await copyToClipboard(text)
  if (success) {
    onSuccess?.()
  } else {
    const error = new Error('复制失败，请手动复制')
    onError?.(error)
    throw error
  }
}

