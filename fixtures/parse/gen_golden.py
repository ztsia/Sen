#!/usr/bin/env python3
# Writes fixtures/parse/golden.json. Expectations are literals written by hand from the contract;
# only uuid4s, `when` epochs (KL wall clock minus 8h, to integer ms) and the masked strings (read from
# the Kotlin OtpMask dump) are computed. skeleton/skeletonHash/id and txn/templateId ids are left "" for the oracle.
import json, sys, uuid, calendar
from datetime import datetime, timedelta

import os
HERE = os.path.dirname(os.path.abspath(__file__))
# usage: python3 fixtures/parse/gen_golden.py [golden.json] [masks.json]; both default to this folder
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "golden.json")
masks = json.load(open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "masks.json"), encoding="utf-8"))

def kl(y, mo, d, h, mi, s, ms):
    utc = datetime(y, mo, d, h, mi, s) - timedelta(hours=8)
    return calendar.timegm(utc.utctimetuple()) * 1000 + ms

def uid():
    return str(uuid.uuid4())

RYT_PKG, TNG_PKG, MYPB_PKG, GRAB_PKG = "my.rytbank.app", "my.com.tngdigital.ewallet", "com.pbb.mypb", "com.grabtaxi.passenger"
USER = "c989b214-13b4-48bc-adae-079a3e1eb4c8"  # fixed, so the tie winner below is stable
RYT, TNG, MYPB, GRAB, RYTL = uid(), uid(), uid(), uid(), uid()

accounts = [
    {"id": RYT, "notifierPackage": RYT_PKG, "archived": False},
    {"id": TNG, "notifierPackage": TNG_PKG, "archived": False},
    {"id": MYPB, "notifierPackage": MYPB_PKG, "archived": False},
    {"id": GRAB, "notifierPackage": GRAB_PKG, "archived": True},
    {"id": RYTL, "notifierPackage": None, "archived": False},
]
account_names = [{"package": RYT_PKG, "label": "Main Account", "accountId": RYTL}]

def tpl(key, pkg, kind, title, text, ignoreReason=None, direction=None, accountId=None, status="active"):
    return {"key": key, "package": pkg, "kind": kind, "ignoreReason": ignoreReason, "direction": direction,
            "accountId": accountId, "status": status, "title": title, "text": text,
            "skeleton": "", "skeletonHash": "", "id": ""}

templates = [
    tpl("ryt-transfer-out", RYT_PKG, "out", "Nice! Transfer settled!",
        "You've sent RM{amount} to {name} on {date}, {time} (GMT+8) using your {account}."),
    tpl("ryt-transfer-in", RYT_PKG, "in", "Your money is in!",
        "You've received RM{amount} from {name} on {date}, {time} (GMT+8)."),
    tpl("ryt-card-paid", RYT_PKG, "out", "Card payment completed \U0001F44D",
        "RM{amount} paid at {merchant} using your {account}."),
    tpl("ryt-card-hold", RYT_PKG, "hold", "Card payment on hold ⏳",
        "RM{amount} is on hold with {merchant} from your {account}."),
    tpl("otp-ignore", RYT_PKG, "ignore", "Ryt Bank",
        "Your TAC is {reference}. Do not share it with anyone.", ignoreReason="otp"),
    tpl("ryt-internal", RYT_PKG, "internal", "Moved to GO+",
        "RM{amount} moved to your GO+ account.", direction="out"),
    tpl("ryt-card-paid-provisional", RYT_PKG, "out", "Card payment completed \U0001F44D",
        "RM{amount} paid at {any}.", status="provisional"),
    tpl("tng-duitnow-out", TNG_PKG, "out", "DuitNow Transfer is successful!",
        "You have successfully transferred RM {amount} to {name}.", accountId=TNG),
    tpl("tng-money-in", TNG_PKG, "in", "You’ve received money!",
        "{name} has transferred RM {amount} to you. Tap here to check the transaction details."),
    tpl("tng-go-cash-in", TNG_PKG, "ignore", "Cash In Successful",
        "You have successfully cashed in RM{amount} into your GO+ account.", ignoreReason="status"),
    tpl("rejected-catchall", TNG_PKG, "out", "{any}", "{any}RM{amount}{any}", status="rejected"),
    tpl("mypb-transfer-in", MYPB_PKG, "in", "Money Received",
        "PBB. You have received a DuitNow Transfer of RM{amount} from {name}."),
    tpl("mypb-time-only", MYPB_PKG, "out", "Payment", "RM{amount} paid at {time}."),
    tpl("mypb-date-only", MYPB_PKG, "out", "Payment made", "RM{amount} paid on {date}."),
    tpl("mypb-balance-ref", MYPB_PKG, "out", "Payment ok",
        "RM{amount} to {merchant}, ref {reference}. Bal RM{balance}"),
    tpl("tie-merchant", MYPB_PKG, "out", "Paid", "RM{amount} to {merchant}."),
    tpl("tie-name", MYPB_PKG, "out", "Paid", "RM{amount} to {name}."),
    tpl("grab-hold", GRAB_PKG, "hold", "RM{amount} is currently on hold",
        "You'll only be charged the final amount once the service is complete. Any unused amount will be returned to your payment method."),
    tpl("grab-order-placed", GRAB_PKG, "ignore", "GrabFood – Group Order",
        "Group order placed! Your food is on the way.", ignoreReason="status"),
    tpl("grab-arrived", GRAB_PKG, "context", "{name}’s group order has arrived",
        "Enjoy your food from {merchant}!"),
    tpl("grab-collected", GRAB_PKG, "ignore", "Collected your food?",
        "Let the host know, so they can ensure everyone gets exactly what they ordered.", ignoreReason="status"),
    tpl("grab-charge", GRAB_PKG, "out", "",
        "Your GrabPay Wallet has been charged MYR {amount} for booking {reference}."),
    tpl("grab-grabcoins", GRAB_PKG, "context", "You just earned {any} GrabCoins from {service}",
        "Check out our catalogue to use your GrabCoins!"),
]

refused = [
    {"title": "Shop", "text": "RM{amount} at {foo}", "kind": "out", "why": "an unknown blank, {foo}"},
    {"title": "Paid", "text": "RM{amount} done}", "kind": "out", "why": "a stray } outside a blank"},
    {"title": "Paid", "text": "Paid at {merchant}", "kind": "out", "why": "a money kind with no {amount}"},
    {"title": "Balance", "text": "Balance RM{balance}", "kind": "in", "why": "a money kind with only {balance}"},
]

normalise = [
    ["‘a’", "'a'"],
    ["xʼy", "x'y"],
    ["x′y", "x'y"],
    ["You’ve received money!", "You've received money!"],
    ["a b", "a b"],
    ["a b", "a b"],
    [" \tTEXT　", "TEXT"],
    [" \t Trim me \t ", "Trim me"],
    ["a\n\nb", "a b"],
    ["a  \t b", "a b"],
    ["﻿x", "x"],
    ["café", "café"],
    ["RM Card Payment", "RM Card Payment"],
    ["", ""],
]

amounts = [
    ["0", 0], ["0.5", 50], ["0.50", 50], ["5", 500], ["5.5", 550], ["12.90", 1290],
    ["1,000", 100000], ["1000.5", 100050], ["1,234.50", 123450],
    ["05.00", None], ["007", None], ["1,00", None], ["12.345", None],
    ["99999999999.99", 9999999999999], ["100000000000.00", None], ["", None], ["1,2345", None],
]

def res(kind, occurredAt, amount=None, balance=None, name=None, merchant=None, service=None,
        account=None, reference=None):
    return {"kind": kind, "amount": amount, "balance": balance, "name": name, "merchant": merchant,
            "service": service, "account": account, "reference": reference, "occurredAt": occurredAt}

def txn(accountId, kind, direction, amount, occurredAt, merchantRaw):
    return {"id": "", "accountId": accountId, "kind": kind, "direction": direction, "amount": amount,
            "occurredAt": occurredAt, "merchantRaw": merchantRaw, "status": "needs_attention"}

def book(eventStatus, tkey, t=None):
    return {"eventStatus": eventStatus, "templateId": "", "txn": t}

def ex(tkey, status, result=None, booking=None):
    return {"template": tkey, "status": status, "result": result, "booking": booking}

NOPE = ex(None, "unparsed")
SKIP = ex(None, "skipped")

events = []

def ev(name, pkg, title, text, when, expect, bigText=None):
    events.append({"name": name, "id": uid(), "package": pkg, "title": title, "text": text,
                   "bigText": bigText, "when": when, "expect": expect})

# ---- the text-block samples, raw ----
w_e1 = kl(2026, 9, 12, 21, 47, 31, 123)
ev("ryt-transfer-out-raw", RYT_PKG, "Nice! Transfer settled!",
   "You've sent RM42.50 to TAN WEI MING on 12/9/2026, 9:47 PM (GMT+8) using your Main Account.", w_e1,
   ex("ryt-transfer-out", "parsed",
      res("out", "2026-09-12T13:47:00Z", amount=4250, name="TAN WEI MING", account="Main Account"),
      book("parsed", "ryt-transfer-out", txn(RYTL, "spend", "out", 4250, "2026-09-12T13:47:00Z", "TAN WEI MING"))))

w_e2 = kl(2026, 9, 12, 21, 48, 2, 456)
ev("ryt-transfer-in-raw", RYT_PKG, "Your money is in!",
   "You've received RM42.50 from TAN WEI MING on 12/9/2026, 9:48 PM (GMT+8).", w_e2,
   ex("ryt-transfer-in", "parsed",
      res("in", "2026-09-12T13:48:00Z", amount=4250, name="TAN WEI MING"),
      book("parsed", "ryt-transfer-in", txn(RYT, "income", "in", 4250, "2026-09-12T13:48:00Z", "TAN WEI MING"))))

w_e3 = kl(2026, 10, 5, 18, 20, 44, 789)
ev("ryt-card-hold-raw", RYT_PKG, "Card payment on hold ⏳",
   "RM150.00 is on hold with Petron from your Main Account.", w_e3,
   ex("ryt-card-hold", "parsed",
      res("hold", "2026-10-05T10:20:44Z", amount=15000, merchant="Petron", account="Main Account"),
      book("parsed", "ryt-card-hold", None)))

w_e4 = kl(2026, 10, 5, 18, 21, 55, 12)
ev("ryt-card-paid-raw", RYT_PKG, "Card payment completed \U0001F44D",
   "RM38.15 paid at Petron using your Main Account.", w_e4,
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:21:55Z", amount=3815, merchant="Petron", account="Main Account"),
      book("parsed", "ryt-card-paid", txn(RYTL, "spend", "out", 3815, "2026-10-05T10:21:55Z", "Petron"))))

w_e5 = kl(2026, 9, 12, 20, 5, 10, 100)
ev("tng-duitnow-out-raw", TNG_PKG, "DuitNow Transfer is successful!",
   "You have successfully transferred RM 18.00 to LIM KAH HOE.", w_e5,
   ex("tng-duitnow-out", "parsed",
      res("out", "2026-09-12T12:05:10Z", amount=1800, name="LIM KAH HOE"),
      book("parsed", "tng-duitnow-out", txn(TNG, "spend", "out", 1800, "2026-09-12T12:05:10Z", "LIM KAH HOE"))))

w_e6 = kl(2026, 9, 12, 20, 10, 0, 250)
ev("tng-money-in-raw", TNG_PKG, "You’ve received money!",
   "TAN WEI MING has transferred RM 18.00 to you. Tap here to check the transaction details.", w_e6,
   ex("tng-money-in", "parsed",
      res("in", "2026-09-12T12:10:00Z", amount=1800, name="TAN WEI MING"),
      book("parsed", "tng-money-in", txn(TNG, "income", "in", 1800, "2026-09-12T12:10:00Z", "TAN WEI MING"))))

w_e7 = kl(2026, 9, 12, 20, 15, 33, 0)
ev("tng-go-cash-in-raw", TNG_PKG, "Cash In Successful",
   "You have successfully cashed in RM25.00 into your GO+ account.", w_e7,
   ex("tng-go-cash-in", "ignored",
      res("ignore", "2026-09-12T12:15:33Z", amount=2500),
      book("ignored", "tng-go-cash-in", None)))

w_e8 = kl(2026, 9, 13, 9, 2, 17, 640)
ev("mypb-transfer-in-raw", MYPB_PKG, "Money Received",
   "PBB. You have received a DuitNow Transfer of RM150.00 from TAN WEI MING.", w_e8,
   ex("mypb-transfer-in", "parsed",
      res("in", "2026-09-13T01:02:17Z", amount=15000, name="TAN WEI MING"),
      book("parsed", "mypb-transfer-in", txn(MYPB, "income", "in", 15000, "2026-09-13T01:02:17Z", "TAN WEI MING"))))

w_e9 = kl(2026, 10, 5, 12, 0, 0, 500)
ev("grab-hold-raw", GRAB_PKG, "RM12.40 is currently on hold",
   "You'll only be charged the final amount once the service is complete. Any unused amount will be returned to your payment method.", w_e9,
   ex("grab-hold", "parsed",
      res("hold", "2026-10-05T04:00:00Z", amount=1240),
      book("parsed", "grab-hold", None)))

w_e10 = kl(2026, 10, 5, 12, 0, 1, 250)
ev("grab-order-placed-raw", GRAB_PKG, "GrabFood – Group Order",
   "Group order placed! Your food is on the way.", w_e10,
   ex("grab-order-placed", "ignored",
      res("ignore", "2026-10-05T04:00:01Z"),
      book("ignored", "grab-order-placed", None)))

w_e11 = kl(2026, 10, 5, 13, 10, 5, 700)
ev("grab-arrived-raw", GRAB_PKG, "Tan Mei Ling’s group order has arrived",
   "Enjoy your food from Nasi Lemak Corner 椰浆饭 - Bangsar [Non-Halal]!", w_e11,
   ex("grab-arrived", "parsed",
      res("context", "2026-10-05T05:10:05Z", name="Tan Mei Ling", merchant="Nasi Lemak Corner 椰浆饭 - Bangsar [Non-Halal]"),
      book("parsed", "grab-arrived", None)))

w_e12 = kl(2026, 10, 5, 13, 10, 30, 0)
ev("grab-collected-raw", GRAB_PKG, "Collected your food?",
   "Let the host know, so they can ensure everyone gets exactly what they ordered.", w_e12,
   ex("grab-collected", "ignored",
      res("ignore", "2026-10-05T05:10:30Z"),
      book("ignored", "grab-collected", None)))

w_e13 = kl(2026, 10, 5, 13, 11, 2, 999)
ev("grab-charge-raw", GRAB_PKG, None,
   "Your GrabPay Wallet has been charged MYR 12.40 for booking 00129876543-K4XQ2PLM7RTWA-G-1.", w_e13,
   ex("grab-charge", "parsed",
      res("out", "2026-10-05T05:11:02Z", amount=1240, reference="00129876543-K4XQ2PLM7RTWA-G-1"),
      book("parsed", "grab-charge", txn(None, "spend", "out", 1240, "2026-10-05T05:11:02Z", None))))

w_e14 = kl(2026, 10, 5, 13, 11, 8, 420)
ev("grab-grabcoins-raw", GRAB_PKG, "You just earned 6 GrabCoins from GrabFood",
   "Check out our catalogue to use your GrabCoins!", w_e14,
   ex("grab-grabcoins", "parsed",
      res("context", "2026-10-05T05:11:08Z", service="GrabFood"),
      book("parsed", "grab-grabcoins", None)))

# ---- the same samples, masked by the real OtpMask (masks.json row = the dump's input order) ----
def masked_ev(name, pkg, row, when, expect, bigText=None):
    ev(name, pkg, masks[row]["out"][0], masks[row]["out"][1], when, expect)

masked_ev("ryt-transfer-out-masked", RYT_PKG, 0, w_e1,
   ex("ryt-transfer-out", "parsed",
      res("out", "2026-09-12T13:47:31Z", amount=4250, name="TAN WEI MING", account="Main Account"),
      book("parsed", "ryt-transfer-out", txn(RYTL, "spend", "out", 4250, "2026-09-12T13:47:31Z", "TAN WEI MING"))))
masked_ev("ryt-transfer-in-masked", RYT_PKG, 1, w_e2,
   ex("ryt-transfer-in", "parsed",
      res("in", "2026-09-12T13:48:02Z", amount=4250, name="TAN WEI MING"),
      book("parsed", "ryt-transfer-in", txn(RYT, "income", "in", 4250, "2026-09-12T13:48:02Z", "TAN WEI MING"))))
masked_ev("ryt-card-hold-masked", RYT_PKG, 2, w_e3,
   ex("ryt-card-hold", "parsed",
      res("hold", "2026-10-05T10:20:44Z", amount=15000, merchant="Petron", account="Main Account"),
      book("parsed", "ryt-card-hold", None)))
masked_ev("ryt-card-paid-masked", RYT_PKG, 3, w_e4,
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:21:55Z", amount=3815, merchant="Petron", account="Main Account"),
      book("parsed", "ryt-card-paid", txn(RYTL, "spend", "out", 3815, "2026-10-05T10:21:55Z", "Petron"))))
masked_ev("tng-duitnow-out-masked", TNG_PKG, 4, w_e5,
   ex("tng-duitnow-out", "parsed",
      res("out", "2026-09-12T12:05:10Z", amount=1800, name="LIM KAH HOE"),
      book("parsed", "tng-duitnow-out", txn(TNG, "spend", "out", 1800, "2026-09-12T12:05:10Z", "LIM KAH HOE"))))
masked_ev("tng-money-in-masked", TNG_PKG, 5, w_e6,
   ex("tng-money-in", "parsed",
      res("in", "2026-09-12T12:10:00Z", amount=1800, name="TAN WEI MING"),
      book("parsed", "tng-money-in", txn(TNG, "income", "in", 1800, "2026-09-12T12:10:00Z", "TAN WEI MING"))))
masked_ev("tng-go-cash-in-masked", TNG_PKG, 6, w_e7,
   ex("tng-go-cash-in", "ignored",
      res("ignore", "2026-09-12T12:15:33Z", amount=2500),
      book("ignored", "tng-go-cash-in", None)))
masked_ev("mypb-transfer-in-masked", MYPB_PKG, 7, w_e8,
   ex("mypb-transfer-in", "parsed",
      res("in", "2026-09-13T01:02:17Z", amount=15000, name="TAN WEI MING"),
      book("parsed", "mypb-transfer-in", txn(MYPB, "income", "in", 15000, "2026-09-13T01:02:17Z", "TAN WEI MING"))))
masked_ev("grab-hold-masked", GRAB_PKG, 8, w_e9,
   ex("grab-hold", "parsed",
      res("hold", "2026-10-05T04:00:00Z", amount=1240),
      book("parsed", "grab-hold", None)))
masked_ev("grab-arrived-masked", GRAB_PKG, 9, w_e11,
   ex("grab-arrived", "parsed",
      res("context", "2026-10-05T05:10:05Z", name="Tan Mei Ling", merchant="Nasi Lemak Corner 椰浆饭 - Bangsar [Non-Halal]"),
      book("parsed", "grab-arrived", None)))
masked_ev("grab-charge-masked", GRAB_PKG, 10, w_e13,
   ex("grab-charge", "parsed",
      res("out", "2026-10-05T05:11:02Z", amount=1240, reference=None),
      book("parsed", "grab-charge", txn(None, "spend", "out", 1240, "2026-10-05T05:11:02Z", None))))
masked_ev("grab-grabcoins-masked", GRAB_PKG, 11, w_e14,
   ex("grab-grabcoins", "parsed",
      res("context", "2026-10-05T05:11:08Z", service="GrabFood"),
      book("parsed", "grab-grabcoins", None)))

# ---- account 7-ELEVEN: merchant with a digit, raw and masked ----
w_7 = kl(2026, 10, 5, 18, 22, 10, 250)
ev("ryt-card-paid-7eleven-raw", RYT_PKG, "Card payment completed \U0001F44D",
   "RM38.15 paid at 7-ELEVEN using your Main Account.", w_7,
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:22:10Z", amount=3815, merchant="7-ELEVEN", account="Main Account"),
      book("parsed", "ryt-card-paid", txn(RYTL, "spend", "out", 3815, "2026-10-05T10:22:10Z", "7-ELEVEN"))))
masked_ev("ryt-card-paid-7eleven-masked", RYT_PKG, 12, w_7,
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:22:10Z", amount=3815, merchant="•-ELEVEN", account="Main Account"),
      book("parsed", "ryt-card-paid", txn(RYTL, "spend", "out", 3815, "2026-10-05T10:22:10Z", "•-ELEVEN"))))

# ---- near-misses: one fixed word changed, per app ----
ev("ryt-near-miss", RYT_PKG, "Nice! Transfer settled!",
   "You've transferred RM42.50 to TAN WEI MING on 12/9/2026, 9:47 PM (GMT+8) using your Main Account.",
   kl(2026, 9, 12, 21, 50, 0, 1), NOPE)
ev("tng-near-miss", TNG_PKG, "DuitNow Transfer is successful!",
   "You have successfully sent RM 18.00 to LIM KAH HOE.", kl(2026, 9, 12, 20, 20, 0, 0), NOPE)
ev("mypb-near-miss", MYPB_PKG, "Money Received",
   "PBB. You have received a DuitNow Transfer of RM150.00 by TAN WEI MING.", kl(2026, 9, 13, 9, 5, 0, 0), NOPE)
ev("grab-near-miss", GRAB_PKG, None,
   "Your GrabPay Wallet has been debited MYR 12.40 for booking 00129876543-K4XQ2PLM7RTWA-G-1.",
   kl(2026, 10, 5, 13, 12, 0, 0), NOPE)

# ---- no amount: skipped ----
ev("ryt-no-amount", RYT_PKG, "Welcome!", "Thanks for banking with us.", kl(2026, 10, 5, 9, 0, 0, 0), SKIP)
ev("tng-no-amount", TNG_PKG, "Account verified", "Your account is verified.", kl(2026, 10, 5, 9, 1, 0, 0), SKIP)

# ---- thousands, curly variant, and the other account routes ----
w_x1 = kl(2026, 10, 5, 10, 5, 40, 100)
ev("ryt-transfer-out-thousands", RYT_PKG, "Nice! Transfer settled!",
   "You've sent RM1,250.00 to TAN WEI MING on 5/10/2026, 10:05 AM (GMT+8) using your Joint Account.", w_x1,
   ex("ryt-transfer-out", "parsed",
      res("out", "2026-10-05T02:05:00Z", amount=125000, name="TAN WEI MING", account="Joint Account"),
      book("parsed", "ryt-transfer-out", txn(RYT, "spend", "out", 125000, "2026-10-05T02:05:00Z", "TAN WEI MING"))))

w_x2 = kl(2026, 9, 12, 20, 10, 1, 1)
ev("tng-money-in-open-quote", TNG_PKG, "You‘ve received money!",
   "TAN WEI MING has transferred RM 18.00 to you. Tap here to check the transaction details.", w_x2,
   ex("tng-money-in", "parsed",
      res("in", "2026-09-12T12:10:01Z", amount=1800, name="TAN WEI MING"),
      book("parsed", "tng-money-in", txn(TNG, "income", "in", 1800, "2026-09-12T12:10:01Z", "TAN WEI MING"))))

w_x3 = kl(2026, 10, 5, 18, 22, 0, 0)
ev("ryt-card-paid-joint-account", RYT_PKG, "Card payment completed \U0001F44D",
   "RM38.15 paid at Petron using your Joint Account.", w_x3,
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:22:00Z", amount=3815, merchant="Petron", account="Joint Account"),
      book("parsed", "ryt-card-paid", txn(RYT, "spend", "out", 3815, "2026-10-05T10:22:00Z", "Petron"))))

# ---- time-only: the day before, and the same day ----
w_t1 = kl(2026, 11, 20, 0, 3, 12, 345)
ev("mypb-time-only-previous-day", MYPB_PKG, "Payment", "RM12.00 paid at 11:58 PM.", w_t1,
   ex("mypb-time-only", "parsed",
      res("out", "2026-11-19T15:58:00Z", amount=1200),
      book("parsed", "mypb-time-only", txn(MYPB, "spend", "out", 1200, "2026-11-19T15:58:00Z", None))))

w_t2 = kl(2026, 11, 20, 22, 30, 40, 321)
ev("mypb-time-only-same-day", MYPB_PKG, "Payment", "RM12.00 paid at 9:47 PM.", w_t2,
   ex("mypb-time-only", "parsed",
      res("out", "2026-11-20T13:47:00Z", amount=1200),
      book("parsed", "mypb-time-only", txn(MYPB, "spend", "out", 1200, "2026-11-20T13:47:00Z", None))))

# ---- date-only: the same day, and another day ----
w_d = kl(2026, 11, 20, 14, 15, 9, 876)
ev("mypb-date-only-same-day", MYPB_PKG, "Payment made", "RM30.00 paid on 20/11/2026.", w_d,
   ex("mypb-date-only", "parsed",
      res("out", "2026-11-20T06:15:09Z", amount=3000),
      book("parsed", "mypb-date-only", txn(MYPB, "spend", "out", 3000, "2026-11-20T06:15:09Z", None))))
ev("mypb-date-only-other-day", MYPB_PKG, "Payment made", "RM30.00 paid on 18/11/2026.", w_d,
   ex("mypb-date-only", "parsed",
      res("out", "2026-11-18T04:00:00Z", amount=3000),
      book("parsed", "mypb-date-only", txn(MYPB, "spend", "out", 3000, "2026-11-18T04:00:00Z", None))))

# ---- the provisional overlap, and the rejected catch-all ----
w_p1 = kl(2026, 10, 5, 18, 23, 0, 0)
ev("ryt-card-paid-provisional-only", RYT_PKG, "Card payment completed \U0001F44D",
   "RM38.15 paid at Petron.", w_p1,
   ex("ryt-card-paid-provisional", "parsed",
      res("out", "2026-10-05T10:23:00Z", amount=3815),
      book("parsed", "ryt-card-paid-provisional", txn(RYT, "spend", "out", 3815, "2026-10-05T10:23:00Z", None))))

ev("tng-rejected-catchall-only", TNG_PKG, "Weird news", "Your RM5.00 reward is ready.",
   kl(2026, 9, 12, 20, 20, 0, 0), NOPE)

# ---- otp-ignore, internal ----
ev("ryt-otp-ignore", RYT_PKG, "Ryt Bank", "Your TAC is 482913. Do not share it with anyone.",
   kl(2026, 10, 5, 18, 24, 0, 0),
   ex("otp-ignore", "ignored",
      res("ignore", "2026-10-05T10:24:00Z", reference="482913"),
      book("ignored", "otp-ignore", None)))

ev("ryt-internal", RYT_PKG, "Moved to GO+", "RM200.00 moved to your GO+ account.", kl(2026, 10, 5, 18, 25, 0, 0),
   ex("ryt-internal", "parsed",
      res("internal", "2026-10-05T10:25:00Z", amount=20000),
      book("parsed", "ryt-internal", txn(RYT, "transfer", "out", 20000, "2026-10-05T10:25:00Z", None))))

# ---- balance and reference ----
w_b1 = kl(2026, 11, 20, 14, 0, 0, 0)
ev("mypb-balance-ref-readable", MYPB_PKG, "Payment ok", "RM20.00 to Kopitiam, ref REFABC. Bal RM1,234.56", w_b1,
   ex("mypb-balance-ref", "parsed",
      res("out", "2026-11-20T06:00:00Z", amount=2000, balance=123456, merchant="Kopitiam", reference="REFABC"),
      book("parsed", "mypb-balance-ref", txn(MYPB, "spend", "out", 2000, "2026-11-20T06:00:00Z", "Kopitiam"))))

w_b2 = kl(2026, 11, 20, 14, 1, 0, 500)
masked_ev("mypb-balance-ref-masked", MYPB_PKG, 13, w_b2,
   ex("mypb-balance-ref", "parsed",
      res("out", "2026-11-20T06:01:00Z", amount=2000, balance=123456, merchant="Kopitiam", reference=None),
      book("parsed", "mypb-balance-ref", txn(MYPB, "spend", "out", 2000, "2026-11-20T06:01:00Z", "Kopitiam"))))

# ---- leading zero: no match ----
ev("ryt-card-paid-leading-zero", RYT_PKG, "Card payment completed \U0001F44D",
   "RM05.00 paid at Petron using your Main Account.", kl(2026, 10, 5, 18, 26, 0, 0), NOPE)

# ---- body: big text wins when it has words, text when big text is blank ----
ev("ryt-card-paid-bigtext", RYT_PKG, "Card payment completed \U0001F44D", "Tap to see details",
   kl(2026, 10, 5, 18, 27, 0, 0),
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:27:00Z", amount=3815, merchant="Petron", account="Main Account"),
      book("parsed", "ryt-card-paid", txn(RYTL, "spend", "out", 3815, "2026-10-05T10:27:00Z", "Petron"))),
   bigText="RM38.15 paid at Petron using your Main Account.")
ev("ryt-card-paid-blank-bigtext", RYT_PKG, "Card payment completed \U0001F44D",
   "RM38.15 paid at Petron using your Main Account.", kl(2026, 10, 5, 18, 28, 0, 0),
   ex("ryt-card-paid", "parsed",
      res("out", "2026-10-05T10:28:00Z", amount=3815, merchant="Petron", account="Main Account"),
      book("parsed", "ryt-card-paid", txn(RYTL, "spend", "out", 3815, "2026-10-05T10:28:00Z", "Petron"))),
   bigText="   ")

# ---- cross-package: a Ryt sample sent by TNG is never read by Ryt's templates ----
ev("tng-sends-ryt-card-text", TNG_PKG, "Card payment completed \U0001F44D",
   "RM38.15 paid at Petron using your Main Account.", kl(2026, 10, 5, 18, 29, 0, 0), NOPE)

# ---- tie-break: two active templates read the same event; the lower id wins (string order) ----
# tie-name's id a7f5c725-... sorts below tie-merchant's b1678376-... for this user, so tie-name wins.
TIE_WINNER = "tie-name"
w_tie = kl(2026, 11, 20, 15, 0, 0, 0)
ev("mypb-tie-break", MYPB_PKG, "Paid", "RM5.00 to Ali.", w_tie,
   ex(TIE_WINNER, "parsed",
      res("out", "2026-11-20T07:00:00Z", amount=500, name="Ali"),
      book("parsed", TIE_WINNER, txn(MYPB, "spend", "out", 500, "2026-11-20T07:00:00Z", "Ali"))))

# ---- near-miss ----
# (the Ryt near-miss above; Grab's charge in the masked form is above)

doc = {
    "user": USER,
    "accounts": accounts,
    "accountNames": account_names,
    "normalise": normalise,
    "amounts": amounts,
    "templates": templates,
    "refused": refused,
    "events": events,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(doc, f, indent=2, ensure_ascii=False)
    f.write("\n")
print("templates", len(templates), "refused", len(refused), "events", len(events), "amounts", len(amounts), "normalise", len(normalise))
