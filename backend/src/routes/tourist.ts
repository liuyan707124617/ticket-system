import { Router } from 'express';
import { touristAuth } from '../middleware/tourist-auth';

const router = Router();

// 所有游客端接口都需要X-OpenID
router.use(touristAuth);

// TODO: 后续实现各控制器
// router.post('/auth/login', authController.login);
// router.get('/home', homeController.getHome);
// router.get('/stock/:date/:ticketTypeId', homeController.getStock);
// router.post('/order/create', orderController.create);
// router.get('/order/current', orderController.current);
// router.get('/order/history', orderController.history);
// router.get('/order/pending', orderController.pending);
// router.get('/order/qrcode', orderController.getQrCode);
// router.post('/payment/wechat-pay', paymentController.wechatPay);
// router.post('/refund/apply', orderController.refund);

export default router;
