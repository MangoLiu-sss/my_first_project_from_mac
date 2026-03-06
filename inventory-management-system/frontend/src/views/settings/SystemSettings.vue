<template>
  <div class="system-settings-container">
    <div class="content-card">
      <div class="form-header">
        <h2 class="form-title">系统设置</h2>
      </div>
      
      <el-tabs v-model="activeTab">
        <!-- 基本设置 -->
        <el-tab-pane label="基本设置" name="basic">
          <el-form
            ref="basicFormRef"
            :model="basicForm"
            :rules="basicRules"
            label-width="120px"
          >
            <el-form-item label="系统名称" prop="systemName">
              <el-input v-model="basicForm.systemName" placeholder="请输入系统名称" />
            </el-form-item>
            
            <el-form-item label="系统版本" prop="systemVersion">
              <el-input v-model="basicForm.systemVersion" placeholder="请输入系统版本" disabled />
            </el-form-item>
            
            <el-form-item label="公司名称" prop="companyName">
              <el-input v-model="basicForm.companyName" placeholder="请输入公司名称" />
            </el-form-item>
            
            <el-form-item label="联系电话" prop="companyPhone">
              <el-input v-model="basicForm.companyPhone" placeholder="请输入联系电话" />
            </el-form-item>
            
            <el-form-item label="公司地址" prop="companyAddress">
              <el-input v-model="basicForm.companyAddress" type="textarea" :rows="2" placeholder="请输入公司地址" />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleSaveBasic" :loading="loading">
                保存设置
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <!-- 库存设置 -->
        <el-tab-pane label="库存设置" name="inventory">
          <el-form
            ref="inventoryFormRef"
            :model="inventoryForm"
            :rules="inventoryRules"
            label-width="120px"
          >
            <el-form-item label="库存预警阈值" prop="stockAlertThreshold">
              <el-input-number
                v-model="inventoryForm.stockAlertThreshold"
                :min="1"
                :max="9999"
                placeholder="库存低于此值将发出预警"
              />
              <span class="form-tip">商品库存低于此值时将显示预警提示</span>
            </el-form-item>
            
            <el-form-item label="自动扣减库存" prop="autoDeductStock">
              <el-switch
                v-model="inventoryForm.autoDeductStock"
                active-text="开启"
                inactive-text="关闭"
              />
              <span class="form-tip">创建销售订单后自动扣减商品库存</span>
            </el-form-item>
            
            <el-form-item label="出库确认" prop="requireOutboundConfirm">
              <el-switch
                v-model="inventoryForm.requireOutboundConfirm"
                active-text="开启"
                inactive-text="关闭"
              />
              <span class="form-tip">销售订单需要手动确认后才扣减库存</span>
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleSaveInventory" :loading="loading">
                保存设置
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <!-- 销售设置 -->
        <el-tab-pane label="销售设置" name="sales">
          <el-form
            ref="salesFormRef"
            :model="salesForm"
            :rules="salesRules"
            label-width="120px"
          >
            <el-form-item label="订单编号前缀" prop="orderNumberPrefix">
              <el-input v-model="salesForm.orderNumberPrefix" placeholder="订单编号前缀" />
              <span class="form-tip">销售订单编号的前缀，例如：SO</span>
            </el-form-item>
            
            <el-form-item label="默认订单状态" prop="defaultOrderStatus">
              <el-select v-model="salesForm.defaultOrderStatus" placeholder="请选择默认状态">
                <el-option label="待处理" value="待处理" />
                <el-option label="已完成" value="已完成" />
              </el-select>
            </el-form-item>
            
            <el-form-item label="订单自动完成" prop="autoCompleteOrders">
              <el-switch
                v-model="salesForm.autoCompleteOrders"
                active-text="开启"
                inactive-text="关闭"
              />
              <span class="form-tip">出库后自动将订单状态标记为已完成</span>
            </el-form-item>
            
            <el-form-item label="小数点精度" prop="decimalPrecision">
              <el-input-number
                v-model="salesForm.decimalPrecision"
                :min="0"
                :max="4"
                placeholder="金额显示的小数位数"
              />
              <span class="form-tip">金额显示的小数位数，通常为2位</span>
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleSaveSales" :loading="loading">
                保存设置
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <!-- 数据备份 -->
        <el-tab-pane label="数据备份" name="backup">
          <div class="backup-section">
            <el-alert
              title="数据备份说明"
              description="定期备份系统数据可以防止数据丢失。请将备份文件下载到安全的地方保存。"
              type="info"
              show-icon
              :closable="false"
            />
            
            <div class="backup-actions">
              <el-button type="primary" @click="handleCreateBackup" :loading="loading">
                创建备份
              </el-button>
            </div>
            
            <!-- 备份历史 -->
            <div class="backup-history">
              <h4>备份历史</h4>
              <el-table :data="backupHistory" stripe style="width: 100%">
                <el-table-column prop="filename" label="文件名" />
                <el-table-column prop="filesize" label="文件大小" width="120" />
                <el-table-column prop="created_at" label="创建时间" width="160">
                  <template #default="scope">
                    {{ formatDate(scope.row.created_at) }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="150">
                  <template #default="scope">
                    <el-button
                      type="primary"
                      size="small"
                      @click="handleDownloadBackup(scope.row)"
                    >
                      下载
                    </el-button>
                    <el-button
                      type="danger"
                      size="small"
                      @click="handleDeleteBackup(scope.row)"
                    >
                      删除
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getSettings, updateSettings, createBackup, getBackupHistory, deleteBackup } from '@/api/settings'
import { formatDate } from '@/utils/auth'

export default {
  name: 'SystemSettings',
  setup() {
    const loading = ref(false)
    const activeTab = ref('basic')
    
    // 基本设置表单
    const basicFormRef = ref()
    const basicForm = reactive({
      systemName: '企业进销存管理系统',
      systemVersion: 'v1.0.0',
      companyName: '',
      companyPhone: '',
      companyAddress: ''
    })
    
    const basicRules = {
      systemName: [
        { required: true, message: '请输入系统名称', trigger: 'blur' }
      ],
      companyName: [
        { required: true, message: '请输入公司名称', trigger: 'blur' }
      ]
    }
    
    // 库存设置表单
    const inventoryFormRef = ref()
    const inventoryForm = reactive({
      stockAlertThreshold: 10,
      autoDeductStock: false,
      requireOutboundConfirm: true
    })
    
    const inventoryRules = {
      stockAlertThreshold: [
        { required: true, message: '请输入库存预警阈值', trigger: 'blur' }
      ]
    }
    
    // 销售设置表单
    const salesFormRef = ref()
    const salesForm = reactive({
      orderNumberPrefix: 'SO',
      defaultOrderStatus: '待处理',
      autoCompleteOrders: false,
      decimalPrecision: 2
    })
    
    const salesRules = {
      orderNumberPrefix: [
        { required: true, message: '请输入订单编号前缀', trigger: 'blur' }
      ],
      defaultOrderStatus: [
        { required: true, message: '请选择默认订单状态', trigger: 'change' }
      ],
      decimalPrecision: [
        { required: true, message: '请输入小数点精度', trigger: 'blur' }
      ]
    }
    
    // 备份历史
    const backupHistory = ref([])
    
    // 获取设置
    const fetchSettings = async () => {
      try {
        const response = await getSettings()
        if (response.settings) {
          const { basic, inventory, sales } = response.settings
          
          if (basic) {
            Object.assign(basicForm, basic)
          }
          
          if (inventory) {
            Object.assign(inventoryForm, inventory)
          }
          
          if (sales) {
            Object.assign(salesForm, sales)
          }
        }
      } catch (error) {
        console.error('获取系统设置失败:', error)
        ElMessage.error('获取系统设置失败')
      }
    }
    
    // 获取备份历史
    const fetchBackupHistory = async () => {
      try {
        const response = await getBackupHistory()
        backupHistory.value = response.backups || []
      } catch (error) {
        console.error('获取备份历史失败:', error)
        ElMessage.error('获取备份历史失败')
      }
    }
    
    // 保存基本设置
    const handleSaveBasic = async () => {
      if (!basicFormRef.value) return
      
      try {
        await basicFormRef.value.validate()
        loading.value = true
        
        await updateSettings({ basic: basicForm })
        ElMessage.success('基本设置保存成功')
      } catch (error) {
        console.error('保存基本设置失败:', error)
        ElMessage.error('保存基本设置失败')
      } finally {
        loading.value = false
      }
    }
    
    // 保存库存设置
    const handleSaveInventory = async () => {
      if (!inventoryFormRef.value) return
      
      try {
        await inventoryFormRef.value.validate()
        loading.value = true
        
        await updateSettings({ inventory: inventoryForm })
        ElMessage.success('库存设置保存成功')
      } catch (error) {
        console.error('保存库存设置失败:', error)
        ElMessage.error('保存库存设置失败')
      } finally {
        loading.value = false
      }
    }
    
    // 保存销售设置
    const handleSaveSales = async () => {
      if (!salesFormRef.value) return
      
      try {
        await salesFormRef.value.validate()
        loading.value = true
        
        await updateSettings({ sales: salesForm })
        ElMessage.success('销售设置保存成功')
      } catch (error) {
        console.error('保存销售设置失败:', error)
        ElMessage.error('保存销售设置失败')
      } finally {
        loading.value = false
      }
    }
    
    // 创建备份
    const handleCreateBackup = async () => {
      try {
        loading.value = true
        
        await createBackup()
        ElMessage.success('备份创建成功')
        fetchBackupHistory() // 刷新备份历史
      } catch (error) {
        console.error('创建备份失败:', error)
        ElMessage.error('创建备份失败')
      } finally {
        loading.value = false
      }
    }
    
    // 下载备份
    const handleDownloadBackup = (backup) => {
      // 这里应该创建一个下载链接
      // 实际项目中可能需要实现文件下载功能
      ElMessage.info(`下载 ${backup.filename} 功能待实现`)
    }
    
    // 删除备份
    const handleDeleteBackup = (backup) => {
      ElMessageBox.confirm(
        `确定要删除备份"${backup.filename}"吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(async () => {
          try {
            await deleteBackup(backup.id)
            ElMessage.success('备份删除成功')
            fetchBackupHistory() // 刷新备份历史
          } catch (error) {
            console.error('删除备份失败:', error)
            ElMessage.error('删除备份失败')
          }
        })
        .catch(() => {
          // 用户取消
        })
    }
    
    onMounted(() => {
      fetchSettings()
      fetchBackupHistory()
    })
    
    return {
      loading,
      activeTab,
      basicFormRef,
      basicForm,
      basicRules,
      inventoryFormRef,
      inventoryForm,
      inventoryRules,
      salesFormRef,
      salesForm,
      salesRules,
      backupHistory,
      handleSaveBasic,
      handleSaveInventory,
      handleSaveSales,
      handleCreateBackup,
      handleDownloadBackup,
      handleDeleteBackup,
      formatDate
    }
  }
}
</script>

<style scoped>
.system-settings-container {
  width: 100%;
}

.form-header {
  margin-bottom: 20px;
}

.form-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.form-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.backup-section {
  padding: 20px 0;
}

.backup-actions {
  margin: 20px 0;
}

.backup-history {
  margin-top: 30px;
}

.backup-history h4 {
  margin-bottom: 15px;
  color: #303133;
}
</style>