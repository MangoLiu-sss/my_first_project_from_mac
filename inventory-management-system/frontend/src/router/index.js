import { createRouter, createWebHistory } from 'vue-router'
import store from '@/store'
import { ElMessage } from 'element-plus'

// 路由组件懒加载
const Login = () => import('@/views/Login.vue')
const Layout = () => import('@/views/Layout.vue')
const Dashboard = () => import('@/views/Dashboard.vue')
const ProductList = () => import('@/views/product/ProductList.vue')
const ProductForm = () => import('@/views/product/ProductForm.vue')
const CategoryList = () => import('@/views/category/CategoryList.vue')
const CategoryForm = () => import('@/views/category/CategoryForm.vue')
const InventoryLog = () => import('@/views/inventory/InventoryLog.vue')
const PurchaseIn = () => import('@/views/inventory/PurchaseIn.vue')
const SalesOut = () => import('@/views/inventory/SalesOut.vue')
const SalesOrderList = () => import('@/views/sales/SalesOrderList.vue')
const SalesOrderForm = () => import('@/views/sales/SalesOrderForm.vue')
const SalesOrderDetail = () => import('@/views/sales/SalesOrderDetail.vue')
const UserList = () => import('@/views/user/UserList.vue')
const UserForm = () => import('@/views/user/UserForm.vue')
const ChangePassword = () => import('@/views/user/ChangePassword.vue')
const Profile = () => import('@/views/user/Profile.vue')
const SystemSettings = () => import('@/views/settings/SystemSettings.vue')

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { title: '登录', requiresAuth: false }
  },
  {
    path: '/',
    name: 'Layout',
    component: Layout,
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: Dashboard,
        meta: { title: '仪表盘', icon: 'Odometer' }
      },
      {
        path: 'products',
        name: 'Products',
        component: ProductList,
        meta: { title: '商品管理', icon: 'Goods' }
      },
      {
        path: 'products/add',
        name: 'ProductAdd',
        component: ProductForm,
        meta: { title: '添加商品', activeMenu: '/products' }
      },
      {
        path: 'products/edit/:id',
        name: 'ProductEdit',
        component: ProductForm,
        meta: { title: '编辑商品', activeMenu: '/products' }
      },
      {
        path: 'categories',
        name: 'Categories',
        component: CategoryList,
        meta: { title: '商品分类', icon: 'Collection' }
      },
      {
        path: 'categories/add',
        name: 'CategoryAdd',
        component: CategoryForm,
        meta: { title: '添加分类', activeMenu: '/categories' }
      },
      {
        path: 'categories/edit/:id',
        name: 'CategoryEdit',
        component: CategoryForm,
        meta: { title: '编辑分类', activeMenu: '/categories' }
      },
      {
        path: 'inventory/logs',
        name: 'InventoryLog',
        component: InventoryLog,
        meta: { title: '库存记录', icon: 'List', requiresAdmin: true }
      },
      {
        path: 'inventory/purchase-in',
        name: 'PurchaseIn',
        component: PurchaseIn,
        meta: { title: '采购入库', icon: 'Plus', requiresAdmin: true }
      },
      {
        path: 'inventory/sales-out',
        name: 'SalesOut',
        component: SalesOut,
        meta: { title: '销售出库', icon: 'Minus', requiresAdmin: true }
      },
      {
        path: 'sales/orders',
        name: 'SalesOrderList',
        component: SalesOrderList,
        meta: { title: '销售订单', icon: 'ShoppingCart' }
      },
      {
        path: 'sales/orders/add',
        name: 'SalesOrderAdd',
        component: SalesOrderForm,
        meta: { title: '创建订单', activeMenu: '/sales/orders' }
      },
      {
        path: 'sales/orders/:id',
        name: 'SalesOrderDetail',
        component: SalesOrderDetail,
        meta: { title: '订单详情', activeMenu: '/sales/orders' }
      },
      {
        path: 'users',
        name: 'UserList',
        component: UserList,
        meta: { title: '用户管理', icon: 'User', requiresAdmin: true }
      },
      {
        path: 'users/add',
        name: 'UserAdd',
        component: UserForm,
        meta: { title: '添加用户', activeMenu: '/users', requiresAdmin: true }
      },
      {
        path: 'users/edit/:id',
        name: 'UserEdit',
        component: UserForm,
        meta: { title: '编辑用户', activeMenu: '/users', requiresAdmin: true }
      },
      {
        path: 'users/change-password/:id',
        name: 'ChangePassword',
        component: ChangePassword,
        meta: { title: '修改密码', activeMenu: '/users', requiresAdmin: true }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: Profile,
        meta: { title: '个人资料', icon: 'UserFilled' }
      },
      {
        path: 'settings',
        name: 'SystemSettings',
        component: SystemSettings,
        meta: { title: '系统设置', icon: 'Setting', requiresAdmin: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = store.state.token
  
  // 设置页面标题
  if (to.meta.title) {
    document.title = `${to.meta.title} - 企业进销存管理系统`
  }
  
  // 检查是否需要登录
  if (to.meta.requiresAuth !== false && !token) {
    next('/login')
    return
  }
  
  // 检查是否需要管理员权限
  if (to.meta.requiresAdmin && store.state.user.role !== '管理员') {
    ElMessage.error('您没有权限访问该页面')
    next('/')
    return
  }
  
  // 如果已登录且访问登录页，则跳转到首页
  if (token && to.path === '/login') {
    next('/')
    return
  }
  
  next()
})

export default router