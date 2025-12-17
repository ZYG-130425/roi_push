// 简单的路由配置
export const routes = {
  '/': 'PushPage',
  '/test': 'TestPage',
  '/denied': 'AccessDenied',
  '/wechat-doc': 'WechatDocPage',
  '/yingdao-task': 'YingdaoTaskPage'
}

export type RouteName = keyof typeof routes




