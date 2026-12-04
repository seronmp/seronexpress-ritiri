# pip install segno
import csv, secrets, segno

BASE_URL = "https://seron-app.com/ritiro/?t="
QUANTE = 50          # numero di carte da generare
SALDO_INIZIALE = 20

with open("carte.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["token", "balance"])          # importa questo CSV in Neon > cards
    for _ in range(QUANTE):
        token = secrets.token_urlsafe(9)
        segno.make(BASE_URL + token, error="m").save(f"qr_{token}.png", scale=12, border=2)
        w.writerow([token, SALDO_INIZIALE])
print("Fatto: carte.csv + file qr_*.png")
