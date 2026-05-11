import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // 创建默认管理员
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.admin.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: hashedPassword,
      role: 'admin',
      permissions: JSON.stringify(['ticket_manage', 'order_manage', 'verify_manage']),
    },
  });
  console.log('✅ 管理员:', admin.username);

  // 创建默认票种（成人票）
  const ticketType = await prisma.ticketType.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: '成人票',
      basePrice: 80,
      unit: '人',
      limitPerUser: 5,
      status: 'active',
    },
  });
  console.log('✅ 票种:', ticketType.name, `¥${ticketType.basePrice}`);

  console.log('🎉 种子数据已写入');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
