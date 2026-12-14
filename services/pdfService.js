const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const fontDir = path.join(__dirname, '..', 'fonts');
const regularFont = path.join(fontDir, 'regular.ttf');
const boldFont = path.join(fontDir, 'bold.ttf');

function registerFonts(doc) {
  if (!fs.existsSync(regularFont) || !fs.existsSync(boldFont)) {
    throw new Error('Добавьте fonts/regular.ttf и fonts/bold.ttf. Инструкция находится в README.md.');
  }
  doc.registerFont('Regular', regularFont);
  doc.registerFont('Bold', boldFont);
}
function money(value) {
  return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(value);
}
const widths = [30, 250, 55, 85, 95];
function drawTableHeader(doc, y) {
  const x = 40;
  const labels = ['№', 'Наименование', 'Кол-во', 'Цена', 'Сумма'];
  doc.save().fillColor('#e8eef7').rect(x, y, 515, 26).fill().restore();
  let currentX = x;
  labels.forEach((label, i) => {
    doc.font('Bold').fontSize(9).fillColor('#172033').text(label, currentX + 5, y + 8, {
      width: widths[i] - 10, align: i >= 2 ? 'right' : 'left', lineBreak: false
    });
    currentX += widths[i];
  });
  doc.moveTo(x, y + 26).lineTo(x + 515, y + 26).strokeColor('#9aa8bb').stroke();
  return y + 26;
}
async function streamOrderPdf(order, verifyUrl, res) {
  const qrBuffer = await QRCode.toBuffer(verifyUrl, { width: 120, margin: 1 });
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
  registerFonts(doc);
  doc.pipe(res);

  doc.font('Bold').fontSize(19).fillColor('#172033').text('СЧЁТ-НАКЛАДНАЯ', 40, 40, { lineBreak: false });
  doc.font('Bold').fontSize(12).text(order.number, 40, 68, { lineBreak: false });
  doc.image(qrBuffer, 450, 38, { width: 88, height: 88 });
  doc.font('Regular').fontSize(8).fillColor('#526176').text('Проверить заказ', 444, 129, { width: 100, align: 'center', lineBreak: false });
  const status = { new: 'Новый', paid: 'Оплачен', cancelled: 'Отменён' };
  doc.font('Regular').fontSize(10).fillColor('#222');
  doc.text(`Дата: ${order.date}`, 40, 100, { lineBreak: false });
  doc.text(`Клиент: ${order.customer.name}`, 40, 118, { width: 330 });
  doc.text(`Email: ${order.customer.email}`, 40, 136, { width: 330 });
  doc.text(`Статус: ${status[order.status] || order.status}`, 40, 154, { lineBreak: false });

  let y = drawTableHeader(doc, 190);
  const bottomLimit = () => doc.page.height - doc.page.margins.bottom - 42;
  let grandTotal = 0;
  order.items.forEach((item, index) => {
    const qty = Number(item.qty);
    const price = Number(item.price);
    const total = qty * price;
    grandTotal += total;
    const titleHeight = doc.heightOfString(item.title, { width: widths[1] - 12, font: 'Regular', fontSize: 9 });
    const rowHeight = Math.max(titleHeight + 12, 24);
    if (y + rowHeight > bottomLimit()) {
      doc.addPage();
      y = drawTableHeader(doc, 40);
    }
    if (index % 2 === 0) doc.save().fillColor('#f7f9fc').rect(40, y, 515, rowHeight).fill().restore();
    let x = 40;
    const cells = [String(index + 1), item.title, String(qty), money(price), money(total)];
    cells.forEach((value, i) => {
      doc.font('Regular').fontSize(9).fillColor('#202938').text(value, x + 5, y + 6, {
        width: widths[i] - 10, height: rowHeight - 8, align: i >= 2 ? 'right' : 'left'
      });
      x += widths[i];
    });
    doc.moveTo(40, y + rowHeight).lineTo(555, y + rowHeight).strokeColor('#e1e6ee').lineWidth(0.5).stroke();
    y += rowHeight;
  });
  if (y + 42 > bottomLimit()) { doc.addPage(); y = 40; }
  doc.font('Bold').fontSize(15).fillColor('#172033').text(`ИТОГО: ${money(grandTotal)}`, 40, y + 14, {
    width: 515, align: 'right', lineBreak: false
  });

  const pages = doc.bufferedPageRange();
  for (let i = pages.start; i < pages.start + pages.count; i++) {
    doc.switchToPage(i);
    doc.font('Regular').fontSize(9).fillColor('#667085').text(`Страница ${i + 1} из ${pages.count}`, 40,
      doc.page.height - 28, { align: 'center', width: doc.page.width - 80, lineBreak: false });
  }
  doc.end();
}
module.exports = { streamOrderPdf };
