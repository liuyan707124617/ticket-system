import { Layout, Menu } from 'antd'
import { Link, useLocation } from 'react-router-dom'
import { TicketOutlined, OrderedListOutlined, ScanOutlined, LogoutOutlined } from '@ant-design/icons'

const { Sider, Content } = Layout

function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()

  const menuItems = [
    { key: '/', icon: <TicketOutlined />, label: <Link to="/">票种管理</Link> },
    { key: '/orders', icon: <OrderedListOutlined />, label: <Link to="/orders">订单管理</Link> },
    { key: '/verify', icon: <ScanOutlined />, label: <Link to="/verify">核销管理</Link> },
  ]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="light">
        <div style={{ padding: '16px', textAlign: 'center', fontSize: '16px', fontWeight: 600, borderBottom: '1px solid #f0f0f0' }}>
          票务管理系统
        </div>
        <Menu selectedKeys={[location.pathname]} items={menuItems} />
        <div style={{ padding: '16px' }}>
          <LogoutOutlined /> 退出
        </div>
      </Sider>
      <Content style={{ padding: 24, background: '#f0f2f5' }}>{children}</Content>
    </Layout>
  )
}

export default AdminLayout
