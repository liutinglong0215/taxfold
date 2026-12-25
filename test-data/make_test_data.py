"""生成对账测试数据。运行: python make_test_data.py"""
import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).parent
random.seed(2026)
START = date(2026, 12, 1)
HEADERS = ["reference_id", "transaction_date", "amount", "currency", "description", "status"]
CN_HEADERS = ["交易单号", "交易日期", "金额", "币种", "说明", "状态"]
PRODUCTS = ["办公用品", "电脑配件", "打印耗材", "网络设备", "软件服务", "维修服务", "咨询服务", "培训服务"]


def row(ref, day, amount, status="已完成", note="货款"):
    return {
        "reference_id": ref,
        "transaction_date": (START + timedelta(days=day % 24)).isoformat(),
        "amount": f"{amount:.2f}",
        "currency": "CNY",
        "description": f"订单 {ref} {note}",
        "status": status,
    }


def base_row(ref, day):
    return row(ref, day, round(random.uniform(50, 20000), 2), note=random.choice(PRODUCTS))


a_rows, b_rows = [], []

# 1. 完全一致（80 条）
for i in range(80):
    r = base_row(f"ORD-{10001 + i}", i)
    a_rows.append(r)
    b_rows.append(dict(r))

# 2. 在容差范围内（4 条）：默认不容差时会报差异，设置容差后应判定为匹配
for i in range(2):
    r = base_row(f"ORD-{10081 + i}", i)
    a_rows.append(r)
    b_rows.append({**r, "amount": f"{float(r['amount']) + 0.5:.2f}"})
for i in range(2):
    r = base_row(f"ORD-{10083 + i}", i)
    a_rows.append(r)
    b_rows.append({**r, "transaction_date": (date.fromisoformat(r["transaction_date"]) + timedelta(days=1)).isoformat()})

# 3. 金额不一致（6 条）：5 条金额不同，1 条金额无法识别
for i, diff in enumerate([0.01, 1, 100, 999.99, 5000]):
    r = base_row(f"ORD-{10085 + i}", i)
    a_rows.append(r)
    b_rows.append({**r, "amount": f"{float(r['amount']) + diff:.2f}"})
r = base_row("ORD-10090", 0)
a_rows.append(r)
b_rows.append({**r, "amount": "待确认"})

# 4. 日期不一致（5 条）
for i, diff in enumerate([2, 3, 5, 10, 30]):
    r = base_row(f"ORD-{10091 + i}", i)
    a_rows.append(r)
    b_rows.append({**r, "transaction_date": (date.fromisoformat(r["transaction_date"]) + timedelta(days=diff)).isoformat()})

# 5. 支付流水缺失（5 条）：只有销售流水
for i in range(5):
    a_rows.append(base_row(f"ORD-{10096 + i}", i))

# 6. 支付流水重复（2 组）：同一单号在支付流水中出现两次
for i in range(2):
    r = base_row(f"ORD-{10101 + i}", i)
    a_rows.append(r)
    b_rows.append(dict(r))
    b_rows.append({**r, "description": r["description"] + "（重复支付）"})

# 7. 销售流水缺失（5 条）：只有支付流水
for i in range(5):
    b_rows.append(base_row(f"ORD-{10103 + i}", i))

# 8. 单号为空（1 条）：无法匹配
a_rows.append({"reference_id": "", "transaction_date": "2026-12-15", "amount": "888.00", "currency": "CNY",
               "description": "单号缺失的订单", "status": "已完成"})

random.shuffle(b_rows)


def write_csv(name, rows, headers):
    with open(OUT / name, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(headers)
        for r in rows:
            w.writerow([r[h] for h in HEADERS])


write_csv("销售流水.csv", a_rows, HEADERS)
write_csv("支付流水.csv", b_rows, HEADERS)
write_csv("支付流水_中文表头.csv", b_rows, CN_HEADERS)
with open(OUT / "销售流水.json", "w", encoding="utf-8") as f:
    json.dump(a_rows, f, ensure_ascii=False, indent=2)

print(f"销售流水 {len(a_rows)} 行, 支付流水 {len(b_rows)} 行")
