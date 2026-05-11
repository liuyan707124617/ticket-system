import { useState, useEffect } from 'react'
import { Table, Card, message, Select, Statistic, Row, Col, Button, Modal, Form, Input } from 'antd'
import { getOrders, refundOrder } from '../api/order'

const statusMap: Record<string, string> = { pending: '待支付', paid: '已支付', verified: '已核销', refunded: '已退款', cancelled: '已取消' }

function OrderMgmt() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<string>()
  const [summary, setSummary] = useState<any>({})
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [refundModal, setRefundModal] = useState(false)
  const [refundId, setRefundId] = useState(0)

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await getOrders({ page, pageSize: 20, status })
      setData(res.data.list)
      setSummary(res.data.summary)
      setTotal(res.data.total)
    } catch {
      message.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [page, status])

  const handleRefund = async () => {
    try {
      await refundOrder(refundId, { refundAmount: 0, reason: '管理员退款' })
      message.success('退款已处理')
      setRefundModal(false)
      loadData()
    } catch {
      message.error('退款失败')
    }
  }

  const columns = [
    { title: '订单号', dataIndex: 'orderNo' },
    { title: '手机号', dataIndex: 'phone' },
    { title: '票种', dataIndex: 'ticketTypeName' },
    { title: '数量', dataIndex: 'quantity', width: 60 },
    { title: '金额', dataIndex: 'amount', render: (v: number) => `¥${v}` },
    { title: '游玩日期', dataIndex: 'visitDate', render: (v: string) => v.slice(0, 10) },
    { title: '状态', dataIndex: 'status', render: (v: string) => statusMap[v] },
    {
      title: '操作',
      render: (_: any, record: any) => record.status === 'paid' ? (
        <Button size="small" onClick={() => { setRefundId(record.orderId); setRefundModal(true) }}>退款</Button>
      ) : null,
    },
  ]

  return (
    <>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={6}><Statistic title="总订单" value={summary.totalOrders || 0} /></Col>
          <Col span={6}><Statistic title="已支付" value={summary.paidOrders || 0} /></Col>
          <Col span={6}><Statistic title="待支付" value={summary.pendingOrders || 0} /></Col>
          <Col span={6}><Statistic title="总金额" value={summary.totalAmount || 0} prefix="¥" /></Col>
        </Row>
      </Card>
      <Card title="订单管理" extra={<Select style={{ width: 120 }} placeholder="状态" allowClear onChange={setStatus} options={Object.entries(statusMap).map(([k, v]) => ({ label: v, value: k }))} />}>
        <Table columns={columns} dataSource={data} rowKey="orderId" loading={loading}
          pagination={{ current: page, pageSize: 20, total, onChange: setPage }} />
      </Card>
      <Modal title="退款处理" open={refundModal} onOk={handleRefund} onCancel={() => setRefundModal(false)}>
        <Form.Item label="退款金额"><Input type="number" /></Form.Item>
        <Form.Item label="退款原因"><Input /></Form.Item>
      </Modal>
    </>
  )
}

export default OrderMgmt
