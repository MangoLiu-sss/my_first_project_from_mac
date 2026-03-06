import { createStore } from 'vuex'
import { setToken, removeToken, getToken } from '@/utils/auth'

export default createStore({
  state: {
    token: getToken(),
    user: (() => {
      try {
        return JSON.parse(localStorage.getItem('inventory_user') || 'null');
      } catch (e) {
        console.error('解析用户信息失败', e);
        return null;
      }
    })(),
    sidebarCollapsed: false,
    isMobile: false
  },
  
  getters: {
    isLoggedIn: state => !!state.token,
    isAdmin: state => state.user && state.user.role === '管理员',
    userName: state => state.user ? state.user.real_name : '',
    userRole: state => state.user ? state.user.role : ''
  },
  
  mutations: {
    SET_TOKEN(state, token) {
      state.token = token
      if (token) {
        setToken(token)
      } else {
        removeToken()
      }
    },
    
    SET_USER(state, user) {
      state.user = user
    },
    
    TOGGLE_SIDEBAR(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
    
    SET_SIDEBAR_COLLAPSED(state, collapsed) {
      state.sidebarCollapsed = collapsed
    },
    
    SET_IS_MOBILE(state, isMobile) {
      state.isMobile = isMobile
    }
  },
  
  actions: {
    // 登录
    login({ commit }, loginData) {
      return new Promise((resolve, reject) => {
        // 这里会调用API进行登录
        commit('SET_TOKEN', 'mock-token')
        commit('SET_USER', loginData.user)
        resolve()
      })
    },
    
    // 登出
    logout({ commit }) {
      commit('SET_TOKEN', null)
      commit('SET_USER', null)
    },
    
    // 获取用户信息
    getUserInfo({ commit, state }) {
      return new Promise((resolve, reject) => {
        // 这里会调用API获取用户信息
        // 暂时使用模拟数据
        if (state.token) {
          const user = {
            id: 1,
            username: 'admin',
            real_name: '系统管理员',
            role: '管理员',
            phone: '13800138000',
            email: 'admin@example.com'
          }
          commit('SET_USER', user)
          resolve(user)
        } else {
          reject(new Error('未登录'))
        }
      })
    },
    
    // 切换侧边栏状态
    toggleSidebar({ commit }) {
      commit('TOGGLE_SIDEBAR')
    },
    
    // 设置侧边栏状态
    setSidebarCollapsed({ commit }, collapsed) {
      commit('SET_SIDEBAR_COLLAPSED', collapsed)
    },
    
    // 设置移动端状态
    setIsMobile({ commit }, isMobile) {
      commit('SET_IS_MOBILE', isMobile)
      // 移动端默认收起侧边栏
      if (isMobile) {
        commit('SET_SIDEBAR_COLLAPSED', true)
      }
    }
  },
  
  modules: {
    // 可以添加其他模块
  }
})