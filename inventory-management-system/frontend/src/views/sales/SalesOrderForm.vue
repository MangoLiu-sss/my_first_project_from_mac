<template>
  <div class="sales-order-form-container">
    <div class="content-card">
      <div class="form-header">
        <h2 class="form-title">创建销售订单</h2>
        <el-button @click="$router.go(-1)">返回</el-button>
      </div>
      
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="客户姓名" prop="customer_name">
              <el-input v-model="form.customer_name" placeholder="请输入客户姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话">
              <el-input v-model="form.customer_phone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="备注">
          <el-input
            v-model="form.notes"
            type="textarea"
            :rows="2"
            placeholder="请输入备注信息"
          />
        </el-form-item>
        
        <el-form-item label="商品列表">
          <el-table :data="form.items" style="width: 100%">
            <el-table-column prop="product_name" label="商品名称" width="200" />
            <el-table-column prop="unit_price" label="单价" width="120" align="right">
              <template #default="scope">
                ￥{{ formatMoney(scope.row.unit_price) }}
              </template>
            </el-table-column>
            <el-table-column prop="quantity" label="数量" width="120" align="center">
              <template #default="scope">
                <el-input-number
                  v-model="scope.row.quantity"
                  :min="1"
                  size="small"
                />
              </template>
            </el-table-column>
            <el-table-column prop="total_price" label="小计" width="120" align="right">
              <template #default="scope">
                ￥{{ formatMoney(scope.row.unit_price * scope.row.quantity) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" align="center">
              <template #default="scope">
                <el-button
                  type="danger"
                  size="small"
                  @click="removeItem(scope.$index)"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <div class="add-product-btn">
            <el-button type="primary" @click="showProductDialog = true">
              添加商品
            </el-button>
          </div>
        </el-form-item>
        
        <el-form-item label="总计" class="total-amount">
          <span class="total-value">￥{{ totalAmount }}</span>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="loading">
            提交
          </el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>
    
    <!-- 商品选择对话框 -->
    <el-dialog v-model="showProductDialog" title="选择商品" width="60%">
      <el-table
        ref="productTableRef"
        :data="products"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="code" label="商品编码" width="120" />
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="selling_price" label="销售价" width="100" align="right">
          <template #default="scope">
            ￥{{ formatMoney(scope.row.selling_price) }}
          </template>
        </el-table-column>
        <el-table-column prop="stock_quantity" label="库存" width="80" align="center" />
      </el-table>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showProductDialog = false">取消</el-button>
          <el-button type="primary" @click="confirmAddProducts">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getProducts } from '@/api/product'
import { createSalesOrder } from '@/api/sales'
import { formatMoney } from '@/utils/auth'

export default {
  name: 'SalesOrderForm',
  setup() {
    const router = useRouter()
    const formRef = ref()
    const productTableRef = ref()
    const loading = ref(false)
    const showProductDialog = ref(false)
    const products = ref([])
    const selectedProducts = ref([])
    
    // 表单数据
    const form = reactive({
      customer_name: '',
      customer_phone: '',
      notes: '',
      items: []
    })
    
    // 表单验证规则
    const rules = {
      customer_name: [
        { required: true, message: '请输入客户姓名', trigger: 'blur' }
      ]
    }
    
    // 总金额
    const totalAmount = computed(() => {
      return form.items.reduce((sum, item) => {
        return sum + (item.unit_price * item.quantity)
      }, 0)
    })
    
    // 获取商品列表
    const fetchProducts = async () => {
      try {
        const response = await getProducts({ status: '启用', limit: 1000 })
        products.value = response.products
      } catch (error) {
        console.error('获取商品列表失败:', error)
        ElMessage.error('获取商品列表失败')
      }
    }
    
    // 处理商品选择变化
    const handleSelectionChange = (selection) => {
      selectedProducts.value = selection
    }
    
    // 确认添加商品
    const confirmAddProducts = () => {
      if (selectedProducts.value.length === 0) {
        ElMessage.warning('请选择商品')
        return
      }
      
      // 添加到表单商品列表
      selectedProducts.value.forEach(product => {
        // 检查是否已添加
        const existingIndex = form.items.findIndex(item => item.product_id === product.id)
        if (existingIndex === -1) {
          form.items.push({
            product_id: product.id,
            product_name: product.name,
            unit_price: product.selling_price,
            quantity: 1
          })
        }
      })
      
      showProductDialog.value = false
    }
    
    // 移除商品
    const removeItem = (index) => {
      form.items.splice(index, 1)
    }
    
    // 提交表单
    const handleSubmit = async () => {
      if (!formRef.value) return
      
      try {
        await formRef.value.validate()
        
        if (form.items.length === 0) {
          ElMessage.warning('请添加商品')
          return
        }
        
        loading.value = true
        
        // 准备提交数据
        const submitData = {
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          notes: form.notes,
          items: form.items.map(item => ({
            product_id: item.product_id,
            unit_price: item.unit_price,
            quantity: item.quantity
          }))
        }
        
        const response = await createSalesOrder(submitData)
        ElMessage.success('订单创建成功')
        router.push(`/sales/orders/${response.order_id}`)
      } catch (error) {
        console.error('创建订单失败:', error)
        ElMessage.error('创建订单失败')
      } finally {
        loading.value = false
      }
    }
    
    // 重置表单
    const handleReset = () => {
      if (formRef.value) {
        formRef.value.resetFields()
      }
      form.items = []
    }
    
    onMounted(() => {
      fetchProducts()
    })
    
    return {
      formRef,
      productTableRef,
      loading,
      form,
      rules,
      showProductDialog,
      products,
      totalAmount,
      handleSelectionChange,
      confirmAddProducts,
      removeItem,
      handleSubmit,
      handleReset,
      formatMoney
    }
  }
}
</script>

<style scoped>
.sales-order-form-container {
  width: 100%;
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.form-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.add-product-btn {
  margin-top: 10px;
  text-align: center;
}

.total-amount {
  font-weight: 600;
}

.total-value {
  font-size: 18px;
  color: #e6a23c;
}
</style>