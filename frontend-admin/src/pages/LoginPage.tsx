import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, Button, Card, Row, Col, message } from 'antd'
import { getCaptcha, login } from '../api/auth'

function LoginPage() {
  const [captcha, setCaptcha] = useState('')
  const [captchaId, setCaptchaId] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const loadCaptcha = async () => {
    try {
      const res = await getCaptcha()
      setCaptcha(res.data.captchaImage)
      setCaptchaId(res.data.captchaId)
    } catch {
      message.error('验证码加载失败')
    }
  }

  useEffect(() => { loadCaptcha() }, [])

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      await login(values.username, values.password, values.captcha, captchaId)
      message.success('登录成功')
      navigate('/')
    } catch {
      message.error('用户名或密码错误')
      loadCaptcha()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f2f5' }}>
      <Card title="景区票务管理系统" style={{ width: 380 }}>
        <Form onFinish={onFinish} layout="vertical">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input placeholder="用户名" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password placeholder="密码" />
          </Form.Item>
          <Row gutter={8}>
            <Col span={14}>
              <Form.Item name="captcha" rules={[{ required: true, message: '请输入验证码' }]}>
                <Input placeholder="验证码" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <img src={captcha} onClick={loadCaptcha} style={{ width: '100%', cursor: 'pointer' }} />
            </Col>
          </Row>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>登录</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default LoginPage
