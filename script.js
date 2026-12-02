
const bills = [10000, 5000, 2000, 1000];
const coins = [500, 100, 50, 10, 5, 1];
const denominations = [...bills, ...coins];

const STORAGE_KEY = "donation_counter_v1";
const MAX_COUNT = 999999999;

let counts = {};
let messageTimer;

function formatYen(amount) {
    return "¥" + amount.toLocaleString("ja-JP");
}

function normalizeCount(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return 0;
    }

    return Math.min(
        MAX_COUNT,
        Math.max(0, Math.floor(number))
    );
}

// 保存データの読み込み
function loadData() {
    let saved = {};

    try {
        saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "{}"
        ) || {};
    } catch (error) {
        console.error("読み込みエラー", error);
    }

    denominations.forEach(value => {
        counts[value] = normalizeCount(saved[value]);
    });
}

// 自動保存
function saveData() {
    const status = document.getElementById("saveStatus");

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(counts)
        );

        status.textContent = "✓ 自動保存済み";
        status.style.color = "#16a34a";
    } catch (error) {
        status.textContent = "保存できませんでした";
        status.style.color = "#dc2626";
    }
}

// 金種別の入力欄を作成
function createRows(values, containerId, isBill) {
    const container = document.getElementById(containerId);

    container.innerHTML = values.map(value => `
        <div class="money-row">

            <div class="denomination">
                <div class="money-icon ${
                    isBill ? "bill" : "coin-" + value
                }">
                    ${isBill ? value / 1000 + "k" : value}
                </div>

                <span>
                    ${value.toLocaleString("ja-JP")}円
                </span>
            </div>

            <div class="count-field">
                <input
                    type="number"
                    inputmode="numeric"
                    min="0"
                    max="${MAX_COUNT}"
                    step="1"
                    placeholder="0"
                    id="count-${value}"
                    aria-label="${value}円の枚数"
                    value="${counts[value] || ""}"
                >
                <span>枚</span>
            </div>

            <div class="subtotal" id="subtotal-${value}">
                ¥0
            </div>

        </div>
    `).join("");

    values.forEach(value => {
        const input = document.getElementById(
            `count-${value}`
        );

        input.addEventListener("input", () => {
            const count = normalizeCount(input.value);

            if (input.value !== "") {
                input.value = count;
            }

            counts[value] = count;

            calculate();
            saveData();
        });

        input.addEventListener("focus", () => {
            input.select();
        });
    });
}

// 合計金額を計算
function calculate() {
    let billTotal = 0;
    let coinTotal = 0;
    let totalCount = 0;

    denominations.forEach(value => {
        const count = counts[value] || 0;
        const subtotal = value * count;

        document.getElementById(
            `subtotal-${value}`
        ).textContent = formatYen(subtotal);

        totalCount += count;

        if (bills.includes(value)) {
            billTotal += subtotal;
        } else {
            coinTotal += subtotal;
        }
    });

    document.getElementById("totalAmount").textContent =
        formatYen(billTotal + coinTotal);

    document.getElementById("totalCount").textContent =
        totalCount.toLocaleString("ja-JP") + " 枚";

    document.getElementById("billTotal").textContent =
        formatYen(billTotal);

    document.getElementById("coinTotal").textContent =
        formatYen(coinTotal);

    document.getElementById("billSubtotal").textContent =
        formatYen(billTotal);

    document.getElementById("coinSubtotal").textContent =
        formatYen(coinTotal);
}

// メッセージ表示
function showMessage(text) {
    const message = document.getElementById("message");

    message.textContent = text;

    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        message.textContent = "";
    }, 3000);
}

// リセット
document.getElementById("resetButton")
    .addEventListener("click", () => {

        const confirmed = confirm(
            "すべての枚数をリセットしますか？"
        );

        if (!confirmed) return;

        denominations.forEach(value => {
            counts[value] = 0;

            document.getElementById(
                `count-${value}`
            ).value = "";
        });

        calculate();
        saveData();

        showMessage("リセットしました");
    });

// 集計結果をコピー
document.getElementById("copyButton")
    .addEventListener("click", async () => {

        const date = new Date().toLocaleString("ja-JP");

        let text = "【募金集計結果】\n";
        text += `集計日時：${date}\n\n`;

        text += "■ 紙幣\n";

        bills.forEach(value => {
            text += `${value.toLocaleString()}円 × `;
            text += `${counts[value]}枚 = `;
            text += `${formatYen(value * counts[value])}\n`;
        });

        text += "\n■ 硬貨\n";

        coins.forEach(value => {
            text += `${value.toLocaleString()}円 × `;
            text += `${counts[value]}枚 = `;
            text += `${formatYen(value * counts[value])}\n`;
        });

        const billTotal = bills.reduce(
            (sum, value) => sum + value * counts[value], 0
        );

        const coinTotal = coins.reduce(
            (sum, value) => sum + value * counts[value], 0
        );

        const totalCount = denominations.reduce(
            (sum, value) => sum + counts[value], 0
        );

        text += "\n━━━━━━━━━━━━━━\n";
        text += `紙幣合計：${formatYen(billTotal)}\n`;
        text += `硬貨合計：${formatYen(coinTotal)}\n`;
        text += `合計枚数：${totalCount}枚\n`;
        text += `募金総額：${formatYen(billTotal + coinTotal)}\n`;
        text += "━━━━━━━━━━━━━━";

        try {
            await navigator.clipboard.writeText(text);
            showMessage("✓ 集計結果をコピーしました");
        } catch (error) {
            showMessage("コピーに失敗しました");
        }
    });

// 初期化
loadData();
createRows(bills, "billList", true);
createRows(coins, "coinList", false);
calculate();
saveData();
