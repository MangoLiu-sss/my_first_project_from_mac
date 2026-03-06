<template>
  <div class="layout-container">
    <!-- 顶部导航栏 -->
    <el-header class="layout-header">
      <div class="header-left">
        <el-icon class="sidebar-toggle" @click="toggleSidebar">
          <Expand v-if="sidebarCollapsed" />
          <Fold v-else />
        </el-icon>
        <h2 class="system-title">企业进销存管理系统</h2>
      </div>
      
      <div class="header-right">
        <el-dropdown @command="handleCommand">
          <div class="user-info">
            <el-avatar :size="36" :icon="UserFilled" />
            <span class="username">{{ userName }}</span>
            <el-icon class="dropdown-icon">
              <ArrowDown />
            </el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">
                <el-icon><User /></el-icon>
                个人资料
              </el-dropdown-item>
              <el-dropdown-item divided command="logout">
                <el-icon><SwitchButton /></el-icon>
                退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>
    
    <div class="layout-main">
      <!-- 侧边栏 -->
      <el-aside class="layout-sidebar" :class="{ collapsed: sidebarCollapsed }">
        <el-menu
          :default-active="activeMenu"
          class="sidebar-menu"
          :collapse="sidebarCollapsed"
          background-color="#304156"
          text-color="#bfcbd9"
          active-text-color="#409eff"
          :unique-opened="true"
          router
        >
          <el-menu-item index="/dashboard">
            <el-icon><Odometer /></el-icon>
            <template #title>仪表盘</template>
          </el-menu-item>
          
          <el-sub-menu index="product">
            <template #title>
              <el-icon><Goods /></el-icon>
              <span>商品管理</span>
            </template>
            <el-menu-item index="/products">商品列表</el-menu-item>
            <el-menu-item index="/categories">商品分类</el-menu-item>
          </el-sub-menu>
          
          <el-sub-menu index="inventory" v-if="isAdmin">
            <template #title>
              <el-icon><Box /></el-icon>
              <span>库存管理</span>
            </template>
            <el-menu-item index="/inventory/logs">库存记录</el-menu-item>
            <el-menu-item index="/inventory/purchase-in">采购入库</el-menu-item>
            <el-menu-item index="/inventory/sales-out">销售出库</el-menu-item>
          </el-sub-menu>
          
          <el-sub-menu index="sales">
            <template #title>
              <el-icon><ShoppingCart /></el-icon>
              <span>销售管理</span>
            </template>
            <el-menu-item index="/sales/orders">销售订单</el-menu-item>
          </el-sub-menu>
          
          <el-menu-item index="/users" v-if="isAdmin">
            <el-icon><User /></el-icon>
            <template #title>用户管理</template>
          </el-menu-item>
          
          <el-menu-item index="/profile">
            <el-icon><UserFilled /></el-icon>
            <template #title>个人资料</template>
          </el-menu-item>
          
          <el-menu-item index="/settings" v-if="isAdmin">
            <el-icon><Setting /></el-icon>
            <template #title>系统设置</template>
          </el-menu-item>
        </el-menu>
      </el-aside>
      
      <!-- 内容区域 -->
      <el-main class="layout-content">
        <router-view v-slot="{ Component, route }">
          <transition name="fade-transform" mode="out-in">
            <keep-alive>
              <component :is="Component" :key="route.path" />
            </keep-alive>
          </transition>
        </router-view>
      </el-main>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useStore } from 'vuex'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus'
import {
  Expand,
  Fold,
  UserFilled,
  ArrowDown,
  User,
  SwitchButton,
  Odometer,
  Goods,
  Box,
  ShoppingCart,
  Setting
} from '@element-plus/icons-vue'

export default {
  name: 'Layout',
  components: {
    Expand,
    Fold,
    UserFilled,
    ArrowDown,
    User,
    SwitchButton,
    Odometer,
    Goods,
    Box,
    ShoppingCart,
    Setting
  },
  setup() {
    const store = useStore()
    const router = useRouter()
    const route = useRoute()
    
    const sidebarCollapsed = computed(() => store.state.sidebarCollapsed)
    const userName = computed(() => store.getters.userName)
    const isAdmin = computed(() => store.getters.isAdmin)
    
    // 当前激活的菜单项
    const activeMenu = computed(() => {
      const { meta, path } = route
      if (meta.activeMenu) {
        return meta.activeMenu
      }
      return path
    })
    
    // 切换侧边栏
    const toggleSidebar = () => {
      store.dispatch('toggleSidebar')
    }
    
    // 处理下拉菜单命令
    const handleCommand = (command) => {
      switch (command) {
        case 'profile':
          router.push('/profile')
          break
        case 'logout':
          handleLogout()
          break
        default:
          break
      }
    }
    
    // 退出登录
    const handleLogout = () => {
      ElMessageBox.confirm(
        '您确定要退出登录吗？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(() => {
          store.dispatch('logout')
          ElMessage.success('已退出登录')
          router.push('/login')
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    // 响应式处理
    const checkMobile = () => {
      const isMobile = window.innerWidth < 768
      store.dispatch('setIsMobile', isMobile)
    }
    
    onMounted(() => {
      checkMobile()
      window.addEventListener('resize', checkMobile)
      
      // 从localStorage加载用户信息到Vuex
      const user = store.getters.userName ? null : JSON.parse(localStorage.getItem('inventory_user') || 'null')
      if (user && !store.state.user) {
        store.commit('SET_USER', user)
      }
    })
    
    onUnmounted(() => {
      window.removeEventListener('resize', checkMobile)
    })
    
    return {
      sidebarCollapsed,
      userName,
      isAdmin,
      activeMenu,
      toggleSidebar,
      handleCommand
    }
  }
}
</script>

<style scoped>
.layout-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
}

.sidebar-toggle {
  font-size: 20px;
  margin-right: 20px;
  cursor: pointer;
  color: #606266;
  transition: color 0.3s;
}

.sidebar-toggle:hover {
  color: #409eff;
}

.system-title {
  color: #303133;
  font-size: 20px;
  font-weight: 600;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 5px 10px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.user-info:hover {
  background-color: #f5f7fa;
}

.username {
  margin-left: 10px;
  margin-right: 5px;
  font-size: 14px;
  color: #606266;
}

.dropdown-icon {
  transition: transform 0.3s;
}

.layout-sidebar {
  transition: width 0.28s;
  overflow: hidden;
}

.layout-sidebar.collapsed {
  width: 64px;
}

.sidebar-menu {
  height: 100%;
  border-right: none;
}

.sidebar-menu:not(.el-menu--collapse) {
  width: 220px;
}

.sidebar-menu .el-menu-item,
.sidebar-menu .el-sub-menu__title {
  height: 50px;
  line-height: 50px;
}

.sidebar-menu .el-sub-menu .el-menu-item {
  min-width: 220px;
  background-color: #1f2d3d !important;
}

.sidebar-menu .el-sub-menu .el-menu-item:hover {
  background-color: #001528 !important;
}

.sidebar-menu .el-sub-menu .el-menu-item.is-active {
  background-color: #001528 !important;
}

.layout-content {
  background-color: #f5f7fa;
  padding: 20px;
  overflow-y: auto;
}

/* 过渡动画 */
.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

@media (max-width: 768px) {
  .layout-header {
    padding: 0 15px;
  }
  
  .system-title {
    font-size: 16px;
  }
  
  .sidebar-toggle {
    margin-right: 15px;
  }
  
  .layout-content {
    padding: 15px;
  }
}
</style>