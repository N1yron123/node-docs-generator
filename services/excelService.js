const ExcelJS = require('exceljs');
const MONEY_FORMAT = '#,##0.00 "₽"';
const border = {
  top: { style: 'thin', color: { argb: 'FFD7DEE8' } },
  left: { style: 'thin', color: { argb: 'FFD7DEE8' } },
  bottom: { style: 'thin', color: { argb: 'FFD7DEE8' } },
  right: { style: 'thin', color: { argb: 'FFD7DEE8' } }
};
function autoFitColumns(sheet) {
  sheet.columns.forEach(column => {
    let max = String(column.header || '').length;
    column.eachCell({ includeEmpty: false }, cell => {
      const value = cell.value;
      max = Math.max(max, String(value && value.formula ? value.formula : value ?? '').length);
    });
    column.width = Math.min(Math.max(max + 3, 12), 50);
  });
}
function styleSheet(sheet) {
  const header = sheet.getRow(1);
  header.height = 24;
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF243B5A' } };
  header.alignment = { vertical: 'middle', wrapText: true };
  sheet.eachRow({ includeEmpty: false }, row => row.eachCell({ includeEmpty: false }, cell => {
    cell.border = border;
    if (row.number > 1) cell.alignment = { vertical: 'middle', wrapText: true };
  }));
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: 'A1', to: sheet.getRow(1).getCell(sheet.columnCount).address };
}
async function streamOrdersExcel(orders, res) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Node Docs Generator';
  workbook.created = new Date();
  const summary = workbook.addWorksheet('Сводка по заказам');
  summary.columns = [
    { header: 'Номер', key: 'number' }, { header: 'Дата', key: 'date' },
    { header: 'Клиент', key: 'customer' }, { header: 'Статус', key: 'status' },
    { header: 'Позиций', key: 'positions' }, { header: 'Итоговая сумма', key: 'total' }
  ];
  orders.forEach(order => {
    const row = summary.addRow({
      number: order.number, date: order.date, customer: order.customer.name, status: order.status,
      positions: order.items.reduce((sum, item) => sum + Number(item.qty), 0)
    });
    row.getCell(6).value = { formula: `SUMIF('Детализация позиций'!A:A,A${row.number},'Детализация позиций'!G:G)` };
  });
  const summaryTotal = summary.rowCount + 1;
  summary.addRow({
    number: 'Итого',
    positions: { formula: `COUNTA(A2:A${summaryTotal - 1})` },
    total: { formula: `SUM(F2:F${summaryTotal - 1})` }
  });
  summary.getRow(summaryTotal).font = { bold: true };

  const details = workbook.addWorksheet('Детализация позиций');
  details.columns = [
    { header: 'Номер заказа', key: 'number' }, { header: 'Дата', key: 'date' },
    { header: 'Наименование', key: 'title' }, { header: 'Кол-во', key: 'qty' },
    { header: 'Цена', key: 'price' }, { header: 'Клиент', key: 'customer' },
    { header: 'Сумма', key: 'total' }
  ];
  orders.forEach(order => order.items.forEach(item => {
    const row = details.addRow({
      number: order.number, date: order.date, title: item.title,
      qty: Number(item.qty), price: Number(item.price), customer: order.customer.name
    });
    row.getCell(7).value = { formula: `D${row.number}*E${row.number}` };
  }));
  const detailTotal = details.rowCount + 1;
  details.addRow({ title: 'Итого', total: { formula: `SUM(G2:G${detailTotal - 1})` } });
  details.getRow(detailTotal).font = { bold: true };
  summary.getColumn('total').numFmt = MONEY_FORMAT;
  details.getColumn('price').numFmt = MONEY_FORMAT;
  details.getColumn('total').numFmt = MONEY_FORMAT;
  styleSheet(summary);
  styleSheet(details);
  autoFitColumns(summary);
  autoFitColumns(details);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="orders-report.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
}
module.exports = { streamOrdersExcel, autoFitColumns };
