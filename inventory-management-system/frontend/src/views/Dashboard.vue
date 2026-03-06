<template>
  <div class="dashboard-container">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="12" :sm="6" :md="6" :lg="6" :xl="6">
        <div class="stats-card stats-card-1">
          <div class="stats-value">{{ basicStats.total_products }}</div>
          <div class="stats-label">商品总数</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6" :md="6" :lg="6" :xl="6">
        <div class="stats-card stats-card-2">
          <div class="stats-value">{{ basicStats.active_products }}</div>
          <div class="stats-label">在售商品</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6" :md="6" :lg="6" :xl="6">
        <div class="stats-card stats-card-3">
          <div class="stats-value">￥{{ formatMoney(basicStats.today_sales) }}</div>
          <div class="stats-label">今日销售额</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6" :md="6" :lg="6" :xl="6">
        <div class="stats-card stats-card-4">
          <div class="stats-value">{{ basicStats.today_orders }}</div>
          <div class="stats-label">今日订单</div>
        </div>
      </el-col>
    </el-row>
    
    <!-- 库存预警和销售趋势 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <div class="content-card">
          <div class="card-header">
            <h3 class="card-title">库存预警</h3>
          </div>
          <div class="card-content">
            <el-table :data="lowStockProducts" stripe style="width: 100%">
              <el-table-column prop="code" label="商品编码" width="100" />
              <el-table-column prop="name" label="商品名称" show-overflow-tooltip />
              <el-table-column prop="category_name" label="分类" width="100" />
              <el-table-column prop="stock_quantity" label="当前库存" width="100" align="center">
                <template #default="scope">
                  <el-tag type="danger">{{ scope.row.stock_quantity }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="stock_alert_threshold" label="预警阈值" width="100" align="center" />
            </el-table>
          </div>
        </div>
      </el-col>
      
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <div class="content-card">
          <div class="card-header">
            <h3 class="card-title">最近7天销售趋势</h3>
          </div>
          <div class="card-content">
            <v-chart
              class="chart"
              :option="salesTrendOption"
              :style="{ height: '300px' }"
            />
          </div>
        </div>
      </el-col>
    </el-row>
    
    <!-- 最近订单和库存变动 -->
    <el-row :gutter="20" class="tables-row">
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <div class="content-card">
          <div class="card-header">
            <h3 class="card-title">最近销售订单</h3>
            <el-button type="text" @click="$router.push('/sales/orders')">查看全部</el-button>
          </div>
          <div class="card-content">
            <el-table :data="recentOrders" stripe style="width: 100%">
              <el-table-column prop="order_number" label="订单编号" width="120" />
              <el-table-column prop="customer_name" label="客户姓名" />
              <el-table-column prop="total_amount" label="金额" width="100" align="right">
                <template #default="scope">
                  ￥{{ formatMoney(scope.row.total_amount) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="80" align="center">
                <template #default="scope">
                  <el-tag :type="getOrderStatusType(scope.row.status)">
                    {{ scope.row.status }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-col>
      
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12" v-if="isAdmin">
        <div class="content-card">
          <div class="card-header">
            <h3 class="card-title">最近库存变动</h3>
            <el-button type="text" @click="$router.push('/inventory/logs')">查看全部</el-button>
          </div>
          <div class="card-content">
            <el-table :data="recentInventoryLogs" stripe style="width: 100%">
              <el-table-column prop="product_name" label="商品名称" show-overflow-tooltip />
              <el-table-column prop="type" label="类型" width="100">
                <template #default="scope">
                  <el-tag :type="getInventoryLogType(scope.row.type)">
                    {{ scope.row.type }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="quantity" label="数量" width="80" align="center">
                <template #default="scope">
                  <span :class="{ 'text-danger': scope.row.quantity < 0 }">
                    {{ scope.row.quantity > 0 ? '+' : '' }}{{ scope.row.quantity }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" label="时间" width="120">
                <template #default="scope">
                  {{ formatDate(scope.row.created_at, 'MM-DD HH:mm') }}
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { useStore } from 'vuex'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent
} from 'echarts/components'
import VChart from 'vue-echarts'
import { getDashboardData, getSimpleDashboardData } from '@/api/dashboard'
import { formatMoney, formatDate } from '@/utils/auth'

// 注册 ECharts 组件
use([
  CanvasRenderer,
  LineChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent
])

export default {
  name: 'Dashboard',
  components: {
    VChart
  },
  setup() {
    const store = useStore()
    const isAdmin = computed(() => store.getters.isAdmin)
    
    const basicStats = ref({
      total_products: 0,
      active_products: 0,
      low_stock_products: 0,
      today_orders: 0,
      today_sales: 0,
      week_orders: 0,
      week_sales: 0
    })
    
    const lowStockProducts = ref([])
    const recentOrders = ref([])
    const recentInventoryLogs = ref([])
    const salesTrend = ref([])
    const categoryDistribution = ref([])
    
    // 销售趋势图表配置
    const salesTrendOption = computed(() => {
      const dates = salesTrend.value.map(item => {
        const date = new Date(item.date)
        return `${date.getMonth() + 1}/${date.getDate()}`
      })
      
      return {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross',
            label: {
              backgroundColor: '#6a7985'
            }
          }
        },
        legend: {
          data: ['销售额', '订单数']
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: [
          {
            type: 'category',
            boundaryGap: false,
            data: dates
          }
        ],
        yAxis: [
          {
            type: 'value',
            name: '销售额',
            position: 'left',
            axisLabel: {
              formatter: '￥{value}'
            }
          },
          {
            type: 'value',
            name: '订单数',
            position: 'right',
            axisLabel: {
              formatter: '{value}单'
            }
          }
        ],
        series: [
          {
            name: '销售额',
            type: 'line',
            areaStyle: {},
            emphasis: {
              focus: 'series'
            },
            data: salesTrend.value.map(item => item.amount)
          },
          {
            name: '订单数',
            type: 'line',
            yAxisIndex: 1,
            emphasis: {
              focus: 'series'
            },
            data: salesTrend.value.map(item => item.orders)
          }
        ]
      }
    })
    
    // 获取仪表盘数据
    const fetchDashboardData = async () => {
      try {
        const response = isAdmin.value
          ? await getDashboardData()
          : await getSimpleDashboardData()
        
        // 基础统计数据
        if (response.basicStats) {
          basicStats.value = response.basicStats
        } else if (response.salesStats) {
          // 普通用户的数据
          basicStats.value = {
            ...basicStats.value,
            today_orders: response.salesStats.orders,
            today_sales: response.salesStats.amount
          }
        }
        
        // 库存预警商品
        if (response.lowStockProducts) {
          lowStockProducts.value = response.lowStockProducts
        }
        
        // 最近订单
        if (response.recentOrders) {
          recentOrders.value = response.recentOrders
        }
        
        // 最近库存变动
        if (response.recentInventoryLogs) {
          recentInventoryLogs.value = response.recentInventoryLogs
        }
        
        // 销售趋势
        if (response.salesTrend) {
          salesTrend.value = response.salesTrend
        }
        
        // 商品分类分布
        if (response.categoryDistribution) {
          categoryDistribution.value = response.categoryDistribution
        }
      } catch (error) {
        console.error('获取仪表盘数据失败:', error)
      }
    }
    
    // 获取订单状态类型
    const getOrderStatusType = (status) => {
      switch (status) {
        case '待处理':
          return 'warning'
        case '已完成':
          return 'success'
        case '已取消':
          return 'danger'
        default:
          return 'info'
      }
    }
    
    // 获取库存变动日志类型
    const getInventoryLogType = (type) => {
      switch (type) {
        case '采购入库':
          return 'success'
        case '销售出库':
          return 'danger'
        case '盘盈入库':
          return 'success'
        case '盘亏出库':
          return 'danger'
        case '报损出库':
          return 'danger'
        default:
          return 'info'
      }
    }
    
    onMounted(() => {
      fetchDashboardData()
    })
    
    return {
      isAdmin,
      basicStats,
      lowStockProducts,
      recentOrders,
      recentInventoryLogs,
      salesTrendOption,
      formatMoney,
      formatDate,
      getOrderStatusType,
      getInventoryLogType
    }
  }
}
</script>

<style scoped>
.dashboard-container {
  width: 100%;
  height: 100%;
}

.stats-row {
  margin-bottom: 20px;
}

.stats-card {
  border-radius: 8px;
  padding: 20px;
  color: #fff;
  transition: all 0.3s ease;
}

.stats-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.stats-card-1 {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stats-card-2 {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stats-card-3 {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stats-card-4 {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stats-value {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 10px;
}

.stats-label {
  font-size: 16px;
  opacity: 0.9;
}

.charts-row {
  margin-bottom: 20px;
}

.tables-row {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.card-content {
  height: 300px;
  overflow: hidden;
}

.chart {
  width: 100%;
  height: 100%;
}

.text-danger {
  color: #f56c6c;
}

@media (max-width: 768px) {
  .stats-value {
    font-size: 22px;
  }
  
  .stats-label {
    font-size: 14px;
  }
  
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .card-content {
    height: 250px;
  }
}
</style>