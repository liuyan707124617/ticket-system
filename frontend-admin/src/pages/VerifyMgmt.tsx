import { useState, useEffect } from 'react'
import { Table, Card, message, Statistic, Row, Col, DatePicker } from 'antd'
import dayjs from 'dayjs'

function VerifyMgmt() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState<any>({})

  const loadData = async () => {
    setLoading(true)
    try {
      // 核销接口待后端完全实现，先展示Mock数据
      setData([
        { orderId: 1, orderNo: '20260509001', ticketTypeName: '成人票', quantity: 2, verifyTime: '2026-05-09 17:30:45', operatorName: 'admin', deviceId: 'device_01' },
      ])
      setSummary({ totalVerified: 1, offlineVerified: 0, failedCount: 0 })
    } catch {
      message.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const columns = [
    { title: '订单号', dataIndex: 'orderNo' },
    { title: '票种', dataIndex: 'ticketTypeName' },
    { title: '数量', dataIndex: 'quantity', width: 60 },
    { title: '核销时间', dataIndex: 'verifyTime' },
    { title: '操作员', dataIndex: 'operatorName' },
    { title: '设备', dataIndex: 'deviceId' },
  ]

  return (
    <>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={8}><Statistic title="今日核销" value={summary.totalVerified || 0} /></Col>
          <Col span={8}><Statistic title="离线核销" value={summary.offlineVerified || 0} /></Col>
          <Col span={8}><Statistic title="失败次数" value={summary.failedCount || 0} /></Col>
        </Row>
      </Card>
      <Card title="核销记录">
        <Table columns={columns} dataSource={data} rowKey="orderId" loading={loading} pagination={false} />
      </Card>
    </>
  )
}

export default VerifyMgmt
