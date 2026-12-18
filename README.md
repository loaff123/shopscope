# ShopScope

The shop has two Arc desk lamps left. The reorder point is five and the target is twelve. Click the lamp in [the live demo](https://loaff123.github.io/shopscope/) to see why the restock list says **10**.

I built this dashboard to put sales, returns and stock on one screen. The sample shop and all the sales are fictional. You can use the dashboard in a browser or run the same calculations from the [command line](cli.js).

[Try the dashboard](https://loaff123.github.io/shopscope/) · [中文演示](https://loaff123.github.io/shopscope/#zh) · [Product CSV](examples/products.csv) · [Sales CSV](examples/sales.csv) · [简体中文说明](#简体中文)

![Sales for the sample shop with the previous period, stock alerts and product breakdown](examples/preview.png)

## Three things to try

1. Select **Gross profit** and point at the graph to compare a day with the same position in the previous period. Keyboard users can focus the graph and use the arrow keys.
2. Choose **Home** and **Last 7 days**. The sales figures change, but there are still two lamps in stock. Inventory comes from the latest snapshot in the product file.
3. Choose **Export Excel**. The four sheets cover the period summary, daily figures, products and the restock list. Category and date selections apply to the export. The table search only changes the view.

The fictional shop sold 528 units after 17 returns from 2 to 31 October 2026. The included data gives **A$20,859** in net sales and **A$12,387** in gross profit. Four products are at or below their reorder points.

## Try your own data

**Import data** takes two UTF-8 files with the headings below. Each file can contain up to 5,000 records and 5 MiB. The browser processes the files locally. Reload to clear the session.

| File | Fields | Meaning |
| --- | --- | --- |
| Products | `sku,product,category,on_hand,reorder_at,target` | One unique product per SKU. When on hand is at or below the reorder point, order enough units to reach the target. |
| Sales | `date,sku,units,returned,unit_price,unit_cost` | Each row is a sale or a batch sold at the same price and cost. Use YYYY-MM-DD dates and AUD amounts with at most two decimals. |

Each sales row counts once, including repeated rows. Enter returns against the original units at the original price and cost. Unknown SKUs, repeated catalogue IDs, impossible dates and over-returns stop the import. The dashboard sums sales after returns and subtracts product cost for those net units to compute gross profit. It does not model overheads or tax adjustments.

Period end is the latest date across the sales file. Missing dates count as zero. An incomplete current period is flagged. The previous period appears only when the file reaches its start. Percentage changes require a positive baseline. The stock figure is independent of sales history.

## Run the calculations alone

Use Node.js 22.19 or newer. No packages to install.

```sh
node cli.js examples/products.csv examples/sales.csv 30
node cli.js examples/products.csv examples/sales.csv 7 Home
node cli.js examples/products.csv examples/sales.csv 30 "*" shop-report.xlsx
node --test
```

The first two commands write JSON to standard output. Monetary values in JSON are integer cents. Providing a new XLSX path writes a workbook in dollars and refuses to overwrite an existing file. [Analysis](src/analysis.js), [CSV parsing](src/csv.js) and [workbook encoding](src/xlsx.js) run without a DOM. The [browser UI](src/app.js) uses those same modules. Open a local copy of `index.html` to run offline. Use `node examples/sample.cjs` only to regenerate the fictional fixtures.

## 简体中文

示例店里只剩 2 盏台灯，补货线是 5 盏，目标库存是 12 盏。打开[中文看板](https://loaff123.github.io/shopscope/#zh)，点台灯就能看到为什么建议补 10 盏。

这是一家虚构的家居用品店。2026 年 10 月 2 日至 31 日，扣除 17 件退货后，净销量为 528 件，净销售额为 20,859 澳元，毛利为 12,387 澳元，4 种商品需要补货。

- 切换净销售额、毛利或净销量，再点折线图查看当天和上期对应日期。选择品类和近 7、14 或 30 天会改变分析范围。
- 库存来自商品表快照。只有现存数量不高于补货线时，才建议补到目标数量。查看历史销量时，库存保持不变。
- 导入两份带上述英文表头的 UTF-8 CSV。每份最多 5,000 条、5 MiB。商品编号在商品表中唯一，销售表每一行都会计入，导入前请检查重复数据。日期使用 YYYY-MM-DD，金额使用澳元，最多两位小数。
- 每行净销量为售出件数减退货件数，退货按原销售行的价格和成本计算。毛利只扣除相应的商品成本。区间截止于最后一个销售日，缺失日期按零处理。上期覆盖不足时不比较，基数非正时不显示增幅。
- 导出 Excel 包含概览、每日明细、商品和补货清单。品类和日期影响导出，搜索只改变页面显示。文件在本机处理，刷新后清空。
- 不需要网页时可直接使用上面的 Node.js 命令。JSON 金额单位为分，Excel 金额为澳元。网页与命令行使用同一套计算逻辑。
