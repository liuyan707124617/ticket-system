import { useState, useEffect } from 'react'
import { Table, Card, message, Button, Input, Space } from 'antd'
import { EditOutlined } from '@ant-design/icons'
import { getTicketTypes, updateTicketType } from '../api/ticket'

function TicketMgmt() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await getTicketTypes()
      setData(res.data.list)
    } catch {
      message.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '票种名称', dataIndex: 'name' },
    { title: '价格', dataIndex: 'basePrice', render: (v: number) => `¥${v}` },
    { title: '单位', dataIndex: 'unit' },
    { title: '限购', dataIndex: 'limitPerUser', render: (v: number) => `${v}张/人` },
    {
      title: '状态',
      dataIndex: 'status',
      render: (v: string) => v === 'active' ? '启用' : '停用',
    },
  ]

  return (
    <Card title="票种管理">
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading} pagination={false} />
    </Card>
  )
}

export default TicketMgmt
