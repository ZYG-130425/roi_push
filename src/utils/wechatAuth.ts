/**
 * 微信企业号网页授权工具函数
 */

// 微信授权配置
export const WECHAT_CONFIG = {
  appid: 'wx7859cc1424e4f8b6',
  agentid: '1000215',
  redirectUri: 'http://rpa.chicmax.net:3001/',
  scope: 'snsapi_base',
  responseType: 'code'
}

// Cookie操作工具
export const cookieUtils = {
  // 设置Cookie
  setCookie(name: string, value: string, days: number = 7): void {
    const expires = new Date()
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`
  },

  // 获取Cookie
  getCookie(name: string): string | null {
    const nameEQ = name + '='
    const ca = document.cookie.split(';')
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i]
      while (c.charAt(0) === ' ') c = c.substring(1, c.length)
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
    }
    return null
  },

  // 删除Cookie
  deleteCookie(name: string): void {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`
  }
}

// URL参数解析工具
export const urlUtils = {
  // 获取URL参数
  getUrlParams(): Record<string, string> {
    const params: Record<string, string> = {}
    const urlParams = new URLSearchParams(window.location.search)
    urlParams.forEach((value, key) => {
      params[key] = value
    })
    return params
  },

  // 构建微信授权URL
  buildWechatAuthUrl(state?: string): string {
    const params = new URLSearchParams({
      appid: WECHAT_CONFIG.appid,
      redirect_uri: encodeURIComponent(WECHAT_CONFIG.redirectUri),
      response_type: WECHAT_CONFIG.responseType,
      scope: WECHAT_CONFIG.scope,
      agentid: WECHAT_CONFIG.agentid
    })
    
    if (state) {
      params.append('state', state)
    }
    
    return `https://open.weixin.qq.com/connect/oauth2/authorize?${params.toString()}#wechat_redirect`
  }
}

// 微信授权管理类
export class WechatAuthManager {
  private static readonly CODE_COOKIE_NAME = 'wechat_auth_code'
  private static readonly STATE_COOKIE_NAME = 'wechat_auth_state'

  /**
   * 检查是否有有效的授权码
   */
  static hasValidCode(): boolean {
    const code = cookieUtils.getCookie(this.CODE_COOKIE_NAME)
    return !!code && code.length > 0
  }

  /**
   * 处理授权回调，保存code到Cookie
   */
  static handleAuthCallback(): boolean {
    const params = urlUtils.getUrlParams()
    const code = params.code
    const state = params.state

    if (code) {
      // 保存code到Cookie，有效期7天
      cookieUtils.setCookie(this.CODE_COOKIE_NAME, code, 7)
      
      // 如果有state参数也保存
      if (state) {
        cookieUtils.setCookie(this.STATE_COOKIE_NAME, state, 7)
      }

      // 清除URL中的参数，避免重复处理
      this.clearUrlParams()
      
      return true
    }

    return false
  }

  /**
   * 获取保存的授权码
   */
  static getAuthCode(): string | null {
    return cookieUtils.getCookie(this.CODE_COOKIE_NAME)
  }

  /**
   * 获取保存的state
   */
  static getAuthState(): string | null {
    return cookieUtils.getCookie(this.STATE_COOKIE_NAME)
  }

  /**
   * 清除授权信息
   */
  static clearAuth(): void {
    cookieUtils.deleteCookie(this.CODE_COOKIE_NAME)
    cookieUtils.deleteCookie(this.STATE_COOKIE_NAME)
  }

  /**
   * 跳转到微信授权页面
   */
  static redirectToWechatAuth(state?: string): void {
    const authUrl = urlUtils.buildWechatAuthUrl(state)
    window.location.href = authUrl
  }

  /**
   * 构建微信授权URL（用于测试）
   */
  static buildWechatAuthUrl(state?: string): string {
    return urlUtils.buildWechatAuthUrl(state)
  }

  /**
   * 清除URL参数
   */
  private static clearUrlParams(): void {
    const url = new URL(window.location.href)
    url.search = ''
    window.history.replaceState({}, document.title, url.toString())
  }

  /**
   * 检查是否需要授权
   */
  static checkAuthRequired(): boolean {
    // 如果URL中有code参数，说明是授权回调
    const params = urlUtils.getUrlParams()
    if (params.code) {
      return false // 正在处理授权回调
    }

    // 检查是否有有效的授权码
    return !this.hasValidCode()
  }
}
