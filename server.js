const express = require('express');
const path = require('path');
const orders = require('./data/orders');
const { streamOrderPdf } = require('./services/pdfService');
const { streamOrdersExcel } = require('./services/excelService');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
const filterOrders = status => status ? orders.filter(order => order.status === status) : orders;

app.get('/api/orders', (req, res) => res.json(filterOrders(req.query.status)));

// Статический маршрут экспорта объявлен раньше параметрического /:id.
app.get('/api/orders/export/xlsx', async (req, res, next) => {
  const filtered = filterOrders(req.query.status);
  if (!filtered.length) return res.status(404).json({ error: 'Заказы по выбранному фильтру не найдены' });
  try { await streamOrdersExcel(filtered, res); } catch (error) { next(error); }
});
app.get('/api/orders/:id/pdf', async (req, res, next) => {
  const order = orders.find(item => item.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Заказ не найден' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="order-${order.number}.pdf"`);
  try {
    await streamOrderPdf(order, `${req.protocol}://${req.get('host')}/api/orders/${order.id}`, res);
  } catch (error) { next(error); }
});
app.get('/api/orders/:id', (req, res) => {
  const order = orders.find(item => item.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Заказ не найден' });
  res.json(order);
});
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: error.message || 'Внутренняя ошибка сервера' });
});
app.listen(PORT, () => console.log(`Сервер запущен: http://localhost:${PORT}`));
