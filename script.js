// =====================================
// FinanceBook V3.2
// script.js
// =====================================

// ===========================
// 全局变量
// ===========================

let records = JSON.parse(localStorage.getItem("records")) || [];
let employees = JSON.parse(localStorage.getItem("employees")) || [];
let salaryRecords =
JSON.parse(localStorage.getItem("salaryRecords")) || [];
let balance = JSON.parse(localStorage.getItem("balance")) || {
    cash: 0,
    momo: 0,
    bank: 0
};
let currencySymbol =
    localStorage.getItem("currencySymbol") || "GH₵";

let currentType = "收入";
let currentEmployee = -1;

let editId = null;
let deleteId = null;

let deletedRecord = null;
let confirmCallback = null;
let currentBookType = "全部";
// 新增：工资结算用
let currentPaySalaryAmount = 0;
let currentPayEmployeeName = "";

// ===========================
// 页面初始化
// ===========================

window.onload = function () {

    showToday();

    loadBalance();

    loadStatistics();

    loadHomeRecords();

    loadRecordPage();

    loadBookPage();

    renderEmployeeCards();

    showHomePage();

    applyCurrencySymbol();

};

// ===========================
// 本地保存
// ===========================

function saveData() {

    localStorage.setItem(
        "records",
        JSON.stringify(records)
    );

    localStorage.setItem(
        "employees",
        JSON.stringify(employees)
    );

  localStorage.setItem(
    "salaryRecords",
    JSON.stringify(salaryRecords)
);

    localStorage.setItem(
        "balance",
        JSON.stringify(balance)
    );

}

// ===========================
// 今日日期
// ===========================

function showToday() {

    const now = new Date();

    const date =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    const obj = document.getElementById("today");

    if (obj) {

        obj.innerHTML = date;

    }

}

// ===========================
// 金额格式化
// ===========================

function formatMoney(value) {

    const number = Math.floor(Number(value) || 0);

    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

}

// ===========================
// Toast
// ===========================

function showToast(text) {

    const toast = document.getElementById("toast");
    const toastText = document.getElementById("toastText");

    if (!toast || !toastText) return;

    toastText.textContent = text;

    toast.classList.add("show");

    setTimeout(function () {

        toast.classList.remove("show");

    }, 2000);

}


// ===========================
// 数据备份
// ===========================

function backupData() {

    const data = {

        version: "FinanceBook V3.2",

        exportTime: new Date().toLocaleString(),

        records: records,

        employees: employees,

        salaryRecords: salaryRecords,

        balance: balance

    };

    const json = JSON.stringify(data, null, 4);

    const blob = new Blob(
        [json],
        {
            type: "application/json"
        }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    const today = new Date();

    const fileName =
        "FinanceBook_Backup_" +
        today.getFullYear() +
        "-" +
        String(today.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(today.getDate()).padStart(2, "0") +
        ".json";

    a.href = url;

    a.download = fileName;

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);

    showToast("数据备份成功");

}
// ===========================
// 恢复数据
// ===========================

function restoreData() {

    const file = document.getElementById("restoreFile");

    if (!file) {

        showToast("恢复组件不存在");

        return;

    }

    file.value = "";

    file.click();

}
// ===========================
// 读取备份文件
// ===========================

function readBackupFile(event) {

    const file = event.target.files[0];

    if (!file) {

        return;

    }

    const reader = new FileReader();

    reader.onload = function (e) {

        try {

            const data = JSON.parse(e.target.result);

            if (
                !data.records ||
                !data.balance ||
                !data.employees
            ) {

                showToast("备份文件格式错误");

                return;

            }

            records = data.records;

            employees = data.employees;

          salaryRecords = data.salaryRecords || [];
            balance = data.balance;

            saveData();

            loadBalance();

            loadStatistics();

            loadHomeRecords();

            loadRecordPage();

            loadBookPage();

            renderEmployeeCards();

            showToast("恢复成功");

        } catch (error) {

            showToast("恢复失败");

        }

    };

    reader.readAsText(file);

}

// ===========================
// 页面切换
// ===========================

function hideAllPages() {

    const pages = [
        "homePage",
        "recordPage",
        "bookPage",
        "employeePage",
        "settingPage"
    ];

    pages.forEach(function (id) {

        const page = document.getElementById(id);

        if (page) {

            page.style.display = "none";

        }

    });

}

function setActiveNav(id) {

    document.querySelectorAll(".nav-item").forEach(function (item) {

        item.classList.remove("active");

    });

    const nav = document.getElementById(id);

    if (nav) {

        nav.classList.add("active");

    }

}

function showHomePage() {

    hideAllPages();

    document.getElementById("homePage").style.display = "block";

    loadBalance();

    loadStatistics();

    loadHomeRecords();

    setActiveNav("navHome");

}

function showRecordPage() {

    hideAllPages();

    document.getElementById("recordPage").style.display = "block";

    loadRecordPage();

    setActiveNav("navRecord");

}

function showBookPage() {

    hideAllPages();

    document.getElementById("bookPage").style.display = "block";

    loadBookPage();

    setActiveNav("navBook");

}

function showEmployeePage() {

    hideAllPages();

    document.getElementById("employeePage").style.display = "block";

    renderEmployeeCards();

    setActiveNav("navEmployee");

}

function showSettingPage() {

    hideAllPages();

    document.getElementById("settingPage").style.display = "block";

    const curInput = document.getElementById("currencyInput");

    if (curInput) curInput.value = currencySymbol;

    loadBalance();

    setActiveNav("navSetting");

}

// ===========================
// 货币符号：一键全局修改
// ===========================

function applyCurrencySymbol() {

    // 替换静态文本（初始值、标签括号）
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        null
    );

    while (walker.nextNode()) {

        const node = walker.currentNode;

        if (
            node.nodeValue &&
            node.nodeValue.indexOf("GH₵") >= 0
        ) {

            node.nodeValue =
                node.nodeValue.split("GH₵").join(currencySymbol);

        }

    }

    // 替换 placeholder
    document.querySelectorAll("input, textarea").forEach(function (el) {

        if (
            el.placeholder &&
            el.placeholder.indexOf("GH₵") >= 0
        ) {

            el.placeholder =
                el.placeholder.split("GH₵").join(currencySymbol);

        }

    });

}

function saveCurrencySymbol() {

    const input = document.getElementById("currencyInput");

    const val = (input ? input.value : "").trim();

    if (!val) {

        showToast("请输入货币符号");

        return;

    }

    currencySymbol = val;

    localStorage.setItem("currencySymbol", val);

    applyCurrencySymbol();

    // 刷新全部统计视图
    loadBalance();

    loadStatistics();

    loadHomeRecords();

    loadRecordPage();

    loadBookPage();

    renderEmployeeCards();

    showToast("货币符号已更新");

}

// ===========================
// 收入 / 支出窗口
// ===========================

function resetRecordDate() {

    const now = new Date();

    document.getElementById("recordDate").value =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

}

function showIncomeForm() {

    editId = null;

    currentType = "收入";

    document.getElementById("formTitle").innerHTML = "➕ 记收入";

    resetRecordDate();

    document.getElementById("money").value = "";

    document.getElementById("remark").value = "";

    document.getElementById("account").selectedIndex = 0;

    const expSel = document.getElementById("expenseRemarkSelect");

    if (expSel) expSel.style.display = "none";

    document.getElementById("recordForm").style.display = "flex";

}

function showExpenseForm() {

    editId = null;

    currentType = "支出";

    document.getElementById("formTitle").innerHTML = "➖ 记支出";

    resetRecordDate();

    document.getElementById("money").value = "";

    document.getElementById("remark").value = "";

    document.getElementById("account").selectedIndex = 0;

    const expSel = document.getElementById("expenseRemarkSelect");

    if (expSel) {

        expSel.style.display = "block";

        expSel.value = "";

    }

    document.getElementById("recordForm").style.display = "flex";

}

function closeForm() {

    document.getElementById("recordForm").style.display = "none";

}

// ===========================
// 支出类别下拉选择
// ===========================

function onExpenseRemarkChange() {

    const select = document.getElementById("expenseRemarkSelect");

    const remark = document.getElementById("remark");

    if (select && remark) {

        remark.value = select.value;

    }

}

function showWithdrawForm() {

    document.getElementById("withdrawMoney").value = "";

    document.getElementById("withdrawRemark").value = "";

    document.getElementById("withdrawAccount").selectedIndex = 0;

    document.getElementById("withdrawForm").style.display = "flex";

}

function closeWithdraw() {

    document.getElementById("withdrawForm").style.display = "none";

}
// ===========================
// 保存收入 / 支出
// ===========================

function saveRecord() {

    const money = Number(document.getElementById("money").value);

    const account = document.getElementById("account").value;

    let remark = document.getElementById("remark").value.trim();

    // 支出类别（下拉选择）
    const expSel = document.getElementById("expenseRemarkSelect");

    let category = "";

    if (expSel && currentType === "支出") {

        category = expSel.value;

    }

    if (isNaN(money) || money <= 0) {

        showToast("请输入正确金额");

        return;

    }

    // 下拉已选但备注为空时（移动端 onchange 未触发兜底）
    if (remark === "" && category) {

        remark = category;

    }

    if (remark === "") {

        remark = "无备注";

    }

    // 日期：默认今天，编辑时可修改（补记/调账）
    let date = document.getElementById("recordDate").value;

    if (!date) {

        const now = new Date();

        date =
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0") + "-" +
            String(now.getDate()).padStart(2, "0");

    }

    // ===========================
    // 编辑模式：先恢复旧记录对余额的影响
    // ===========================

    if (editId !== null) {

        const old = records.find(item => item.id === editId);

        if (old) {

            if (old.type === "收入") {

                if (old.account === "现金") balance.cash -= old.money;
                if (old.account === "MoMo") balance.momo -= old.money;
                if (old.account === "银行") balance.bank -= old.money;

            } else if (old.type === "支出") {

                if (old.account === "现金") balance.cash += old.money;
                if (old.account === "MoMo") balance.momo += old.money;
                if (old.account === "银行") balance.bank += old.money;

            }

        }

    }

    // ===========================
    // 新余额计算
    // ===========================

    if (currentType === "收入") {

        if (account === "现金") balance.cash += money;
        if (account === "MoMo") balance.momo += money;
        if (account === "银行") balance.bank += money;

    } else {

        if (account === "现金" && balance.cash < money) {

            showToast("现金余额不足");

            return;

        }

        if (account === "MoMo" && balance.momo < money) {

            showToast("MoMo余额不足");

            return;

        }

        if (account === "银行" && balance.bank < money) {

            showToast("银行余额不足");

            return;

        }

        if (account === "现金") balance.cash -= money;
        if (account === "MoMo") balance.momo -= money;
        if (account === "银行") balance.bank -= money;

    }

    const record = {

        id: editId || Date.now(),

        date: date,

        type: currentType,

        account: account,

        money: money,

        remark: remark,

        category: category

    };

    if (editId !== null) {

        const index = records.findIndex(item => item.id === editId);

        if (index >= 0) {

            records[index] = record;

        }

        editId = null;

    } else {

        records.unshift(record);

    }

    saveData();

    loadBalance();

    loadStatistics();

    loadHomeRecords();

    loadRecordPage();

    loadBookPage();

    closeForm();

    showToast("保存成功");

}

// ===========================
// 保存提现
// ===========================

function saveWithdraw() {

    const money = Number(document.getElementById("withdrawMoney").value);

    const account = document.getElementById("withdrawAccount").value;

    let remark = document.getElementById("withdrawRemark").value.trim();

    if (isNaN(money) || money <= 0) {

        showToast("请输入正确金额");

        return;

    }

    if (remark === "") {

        remark = account === "国" ? "现金转出" : "提现到现金";

    }

    if (account === "MoMo") {

        if (balance.momo < money) {

            showToast("MoMo余额不足");

            return;

        }

        balance.momo -= money;

        balance.cash += money;

    }

    if (account === "银行") {

        if (balance.bank < money) {

            showToast("银行余额不足");

            return;

        }

        balance.bank -= money;

        balance.cash += money;

    }

    if (account === "国") {

        if (balance.cash < money) {

            showToast("现金余额不足");

            return;

        }

        balance.cash -= money;

    }

    const now = new Date();

    const date =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    records.unshift({

        id: Date.now(),

        date: date,

        type: "提现",

        account: account,

        money: money,

        remark: remark

    });

    saveData();

    loadBalance();

    loadStatistics();

    loadHomeRecords();

    loadRecordPage();

    loadBookPage();

    closeWithdraw();

    showToast("提现成功");

}
// ===========================
// 刷新余额
// ===========================

function loadBalance() {

    const cash = document.getElementById("cash");
    const momo = document.getElementById("momo");
    const bank = document.getElementById("bank");
    const total = document.getElementById("totalAsset");

if (cash) {
    cash.innerHTML = formatMoney(balance.cash);
}

if (momo) {
    momo.innerHTML = formatMoney(balance.momo);
}

if (bank) {
    bank.innerHTML = formatMoney(balance.bank);
}

    if (total) {

        const all =
            Number(balance.cash) +
            Number(balance.momo) +
            Number(balance.bank);

        total.innerHTML = currencySymbol + all.toFixed(2);

    }

}

// ===========================
// 首页统计
// ===========================

function loadStatistics() {

    const now = new Date();

    const today =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0");

    const month =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0");

    let todayIncome = 0;
    let todayExpense = 0;

    let monthIncome = 0;
    let monthExpense = 0;

    let monthCount = 0;

    records.forEach(function (item) {

        if (item.date.startsWith(month)) {

            monthCount++;

        }

        if (item.type === "收入" && item.date === today) {

            todayIncome += item.money;

        }

        if (item.type === "支出" && item.date === today) {

            todayExpense += item.money;

        }

        if (item.type === "收入" && item.date.startsWith(month)) {

            monthIncome += item.money;

        }

        if (item.type === "支出" && item.date.startsWith(month)) {

            monthExpense += item.money;

        }

    });

    document.getElementById("todayIncome").innerHTML =
        currencySymbol + todayIncome.toFixed(2);

    document.getElementById("todayExpense").innerHTML =
        currencySymbol + todayExpense.toFixed(2);

    document.getElementById("monthIncome").innerHTML =
        currencySymbol + monthIncome.toFixed(2);

    document.getElementById("monthExpense").innerHTML =
        currencySymbol + monthExpense.toFixed(2);

    document.getElementById("monthCount").innerHTML =
        monthCount + " 笔";

}

// ===========================
// 首页最近5条
// ===========================

function loadHomeRecords() {

    const tbody = document.getElementById("homeRecordList");

    if (!tbody) return;

    if (records.length === 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="6">暂无记录</td>
        </tr>
        `;

        return;

    }

    let html = "";

    records.slice(0, 5).forEach(function (item) {

        html += `
        <tr>

            <td>${item.date}</td>

            <td>${getTypeTag(item.type)}</td>

            <td>${item.account}</td>

            <td>${currencySymbol}${item.money.toFixed(2)}</td>

            <td>${item.remark}</td>

            <td>

                <button
                    class="edit-btn"
                    onclick="editRecord(${item.id})">

                    编辑

                </button>

                <button
                    class="delete-btn"
                    onclick="deleteRecord(${item.id})">

                    删除

                </button>

            </td>

        </tr>
        `;

    });

    tbody.innerHTML = html;

}
// ===========================
// 流水页：月份/类型筛选 + 汇总

let currentFlowType = "全部";
let flowInit = false;

function showFlowType(type) {

    currentFlowType = type;

    document.querySelectorAll("#recordPage .type-filter button")
        .forEach(function (btn) {

            btn.classList.remove("active");

            if (btn.innerText === type) {

                btn.classList.add("active");

            }

        });

    loadRecordPage();

}

function updateFlowYearFilter() {

    const select = document.getElementById("flowYearFilter");

    if (!select) return;

    const prev = select.value;

    const years = [...new Set(records.map(item => item.date.substring(0, 4)))];

    years.sort();

    let html = '<option value="">全部年份</option>';

    years.forEach(function (year) {

        html += '<option value="' + year + '">' + year + '年</option>';

    });

    select.innerHTML = html;

    if (prev && years.indexOf(prev) >= 0) {

        select.value = prev;

    }

}

function loadRecordPage() {

    const tbody = document.getElementById("recordPageList");

    if (!tbody) return;

    updateFlowYearFilter();

    const yearSel = document.getElementById("flowYearFilter");

    const monthSel = document.getElementById("flowMonthFilter");

    // 首次进入默认当前年月
    if (!flowInit) {

        const now = new Date();

        if (yearSel) yearSel.value = String(now.getFullYear());

        if (monthSel) monthSel.value = String(now.getMonth() + 1);

        flowInit = true;

    }

    const year = yearSel ? yearSel.value : "";

    const month = monthSel ? monthSel.value : "";

    tbody.innerHTML = "";

    let count = 0;

    let incomeTotal = 0;

    let expenseTotal = 0;

    let withdrawTotal = 0;

    records.forEach(function (item) {

        if (year && !item.date.startsWith(year)) return;

        if (month) {

            const m = String(month).padStart(2, "0");

            if (item.date.substring(5, 7) !== m) return;

        }

        // 汇总（不受类型筛选影响）
        if (item.type === "收入") incomeTotal += item.money;

        else if (item.type === "支出") expenseTotal += item.money;

        else if (item.type === "提现") withdrawTotal += item.money;

        // 列表（受类型筛选影响）
        if (currentFlowType !== "全部" && item.type !== currentFlowType) return;

        count++;

        const shortRemark = item.remark.length > 2
            ? item.remark.substring(0, 2) + "…"
            : item.remark;

        tbody.innerHTML += `
<tr>
    <td>${item.date}</td>
    <td>${getTypeTag(item.type)}</td>
    <td>${item.account}</td>
    <td class="${moneyColorClass(item.type)}">${item.money.toFixed(2)}</td>
    <td class="remark-cell" onclick="showRemark('${item.remark.replace(/'/g,"\\'")}')">
        ${shortRemark}
    </td>
    <td>
        <button class="edit-btn" onclick="editRecord(${item.id})">编辑</button>
        <button class="delete-btn" onclick="deleteRecord(${item.id})">删除</button>
    </td>
</tr>
`;

    });

    if (count === 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="6">没有找到记录</td>
        </tr>
        `;

    }

    document.getElementById("recordCount").innerHTML = count + " 笔";

    document.getElementById("flowIncome").innerHTML =
        currencySymbol + incomeTotal.toFixed(2);

    document.getElementById("flowExpense").innerHTML =
        currencySymbol + expenseTotal.toFixed(2);

    document.getElementById("flowWithdraw").innerHTML =
        currencySymbol + withdrawTotal.toFixed(2);

}

function moneyColorClass(type) {

    if (type === "收入") return "money-income";

    if (type === "支出") return "money-expense";

    return "money-withdraw";

}

// ===========================
// 导出 CSV（Excel 可直接打开）
// ===========================

function exportCSV() {

    if (records.length === 0) {

        showToast("暂无数据可导出");

        return;

    }

    const header = ["日期", "类型", "账户", "金额", "备注"];

    const rows = records.map(function (item) {

        return [
            item.date,
            item.type,
            item.account,
            item.money.toFixed(2),
            item.remark
        ];

    });

    const csvContent = [header].concat(rows)
        .map(function (row) {

            return row.map(function (cell) {

                const s = String(cell);

                return /[",\n]/.test(s)
                    ? '"' + s.replace(/"/g, '""') + '"'
                    : s;

            }).join(",");

        })
        .join("\r\n");

    const blob = new Blob(
        ["\ufeff" + csvContent],
        { type: "text/csv;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    const today = new Date();

    a.href = url;

    a.download =
        "FinanceBook_" +
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0") +
        ".csv";

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);

    showToast("导出成功");

}
// ===========================
// 账本页面
// ===========================

function loadBookPage() {

    updateYearFilter();

    filterBook();

}

// ===========================
// 更新年份
// ===========================

function updateYearFilter() {

    const select = document.getElementById("yearFilter");

    if (!select) return;

    const years = [...new Set(records.map(item => item.date.substring(0,4)))];

    years.sort();

    select.innerHTML = `<option value="">全部年份</option>`;

    years.forEach(function(year){

        select.innerHTML += `
        <option value="${year}">
            ${year}年
        </option>
        `;

    });

}

// ===========================
// 类型切换
// ===========================

function showBookType(type){

    currentBookType = type;

    document.querySelectorAll(".type-filter button")
    .forEach(function(btn){

        btn.classList.remove("active");

        if(btn.innerText === type){

            btn.classList.add("active");

        }

    });

    filterBook();

}
// ===========================
// 账本筛选
// ===========================

function filterBook() {

    const year =
        document.getElementById("yearFilter").value;

    const month =
        document.getElementById("monthFilter").value;

    const keyword =
        document.getElementById("searchRemark")
        .value
        .trim()
        .toLowerCase();

    const tbody =
        document.getElementById("bookList");

    if (!tbody) return;

    tbody.innerHTML = "";

    let total = 0;
    let count = 0;

    records.forEach(function (item) {

        // 年份
        if (year && !item.date.startsWith(year)) {
            return;
        }

        // 月份
        if (month) {

            const m = String(month).padStart(2, "0");

            if (item.date.substring(5, 7) !== m) {
                return;
            }

        }

        // 类型
        if (
            currentBookType !== "全部" &&
            item.type !== currentBookType
        ) {
            return;
        }

        // 备注搜索
        if (
            keyword &&
            !item.remark.toLowerCase().includes(keyword)
        ) {
            return;
        }

        count++;

        total += item.money;

        tbody.innerHTML += `

<tr>

    <td>${item.date}</td>

    <td>${getTypeTag(item.type)}</td>

    <td>${item.account}</td>

    <td>${currencySymbol}${item.money.toFixed(2)}</td>

    <td
        class="remark-cell"
        onclick="showRemark('${item.remark.replace(/'/g,"\\'")}')">

        ${
            item.remark.length > 8
            ? item.remark.substring(0, 8) + "..."
            : item.remark
        }

    </td>

</tr>

`;

    });

    if (count === 0) {

        tbody.innerHTML = `

<tr>

    <td colspan="5">

        没有找到记录

    </td>

</tr>

`;

    }

    document.getElementById("bookCount").innerHTML = count;

    document.getElementById("bookTotal").innerHTML =
        currencySymbol + total.toFixed(2);

}
// ===========================
// 账本页：账本 / 统计 切换
// ===========================

let currentStatsType = "支出";

function switchBookTab(tab) {

    const tabs = document.querySelectorAll(".book-tabs .employee-tab");

    tabs.forEach(function (t) {

        t.classList.remove("active");

    });

    if (tab === "book") {

        if (tabs.length > 0) tabs[0].classList.add("active");

        document.getElementById("bookContent").style.display = "block";

        document.getElementById("bookStatsContent").style.display = "none";

        filterBook();

    } else {

        if (tabs.length > 1) tabs[1].classList.add("active");

        document.getElementById("bookContent").style.display = "none";

        document.getElementById("bookStatsContent").style.display = "block";

        loadStatsPage();

    }

}

// ===========================
// 统计页：年份筛选
// ===========================

function loadStatsPage() {

    updateStatsYearFilter();

    renderStatsList();

}

function updateStatsYearFilter() {

    const select = document.getElementById("statsYearFilter");

    if (!select) return;

    const years = [...new Set(records.map(item => item.date.substring(0, 4)))];

    years.sort();

    select.innerHTML = '<option value="">全部年份</option>';

    years.forEach(function (year) {

        select.innerHTML +=
            '<option value="' + year + '">' + year + '年</option>';

    });

}

// ===========================
// 统计页：收入 / 支出 切换
// ===========================

function switchStatsType(type) {

    currentStatsType = type;

    const buttons =
        document.querySelectorAll("#bookStatsContent .type-filter button");

    buttons.forEach(function (btn) {

        btn.classList.remove("active");

        if (btn.innerText.indexOf(type) >= 0) {

            btn.classList.add("active");

        }

    });

    renderStatsList();

}

// ===========================
// 统计页：分类统计渲染
// ===========================

function renderStatsList() {

    const year =
        document.getElementById("statsYearFilter").value;

    const month =
        document.getElementById("statsMonthFilter").value;

    const listBox = document.getElementById("statsList");

    if (!listBox) return;

    // 固定类别：收入按账户，支出按类别
    let categories = [];

    if (currentStatsType === "收入") {

        categories = ["现金", "MoMo", "银行"];

    } else {

        categories = ["生活", "采购", "车费", "借支", "话费", "电费", "税务", "工资", "其他"];

    }

    const map = {};

    categories.forEach(function (c) {

        map[c] = 0;

    });

    records.forEach(function (item) {

        if (item.type !== currentStatsType) return;

        if (year && !item.date.startsWith(year)) return;

        if (month) {

            const m = String(month).padStart(2, "0");

            if (item.date.substring(5, 7) !== m) return;

        }

        if (currentStatsType === "收入") {

            if (map[item.account] !== undefined) {

                map[item.account] += item.money;

            }

        } else {

            let key = "其他";

            if (item.category && categories.indexOf(item.category) >= 0) {

                key = item.category;

            } else if (categories.indexOf(item.remark) >= 0) {

                key = item.remark;

            } else if (item.remark && item.remark.indexOf("工资结算") === 0) {

                key = "工资";

            }

            map[key] += item.money;

        }

    });

    let total = 0;

    categories.forEach(function (key) {

        total += map[key];

    });

    document.getElementById("statsCount").innerHTML = categories.length;

    document.getElementById("statsTotal").innerHTML =
        currencySymbol + total.toFixed(2);

    let items = "";

    categories.forEach(function (key) {

        items +=
            '<div class="stats-item">' +
            '<span class="stats-name">' + key + '</span>' +
            '<span class="stats-money">' + currencySymbol + map[key].toFixed(2) + '</span>' +
            '</div>';

    });

    // 支出统计两列卡片，收入统计单列
    if (currentStatsType === "支出") {

        listBox.innerHTML = '<div class="stats-grid">' + items + '</div>';

    } else {

        listBox.innerHTML = items;

    }

}
// ===========================
// 编辑记录
// ===========================

function editRecord(id) {

    const record = records.find(function (item) {

        return item.id === id;

    });

    if (!record) {

        showToast("记录不存在");

        return;

    }

    editId = id;

    currentType = record.type;

    document.getElementById("recordDate").value = record.date;

    document.getElementById("money").value = record.money;

    document.getElementById("account").value = record.account;

    document.getElementById("remark").value = record.remark;

    document.getElementById("formTitle").innerHTML =
        record.type === "收入"
            ? "➕ 编辑收入"
            : "➖ 编辑支出";

    const expSel = document.getElementById("expenseRemarkSelect");

    if (expSel) {

        if (record.type === "支出") {

            const cats = ["生活", "采购", "车费", "借支", "话费", "电费", "税务", "工资", "其他"];

            expSel.style.display = "block";

            let cat = "";

            if (record.category && cats.indexOf(record.category) >= 0) {

                cat = record.category;

            } else if (cats.indexOf(record.remark) >= 0) {

                cat = record.remark;

            } else if (record.remark && record.remark.indexOf("工资结算") === 0) {

                cat = "工资";

            }

            expSel.value = cat;

        } else {

            expSel.style.display = "none";

        }

    }

    document.getElementById("recordForm").style.display = "flex";

}

// ===========================
// 删除记录
// ===========================

function deleteRecord(id) {

    deleteId = id;

    document.getElementById("deleteModal").style.display = "flex";

}

function closeDeleteModal() {

    deleteId = null;

    document.getElementById("deleteModal").style.display = "none";

}

// ===========================
// 确认删除
// ===========================

function confirmDelete() {

// 员工模块删除（请假 / 预支 / 业绩）
if (confirmCallback) {

    confirmCallback();

    confirmCallback = null;

    closeDeleteModal();

    return;

}

// 流水删除
if (deleteId === null) {

    return;

}

    const index = records.findIndex(function (item) {

        return item.id === deleteId;

    });

    if (index === -1) {

        closeDeleteModal();

        return;

    }

    const record = records[index];

    // 恢复余额

    if (record.type === "收入") {

        if (record.account === "现金") balance.cash -= record.money;

        if (record.account === "MoMo") balance.momo -= record.money;

        if (record.account === "银行") balance.bank -= record.money;

    }

    if (record.type === "支出") {

        if (record.account === "现金") balance.cash += record.money;

        if (record.account === "MoMo") balance.momo += record.money;

        if (record.account === "银行") balance.bank += record.money;

    }

    if (record.type === "提现") {

        if (record.account === "国") {

            balance.cash += record.money;

        } else {

            balance.cash -= record.money;

            if (record.account === "MoMo") balance.momo += record.money;

            if (record.account === "银行") balance.bank += record.money;

        }

    }

    deletedRecord = record;

    records.splice(index, 1);

    saveData();

    loadBalance();

    loadStatistics();

    loadHomeRecords();

    loadRecordPage();

    loadBookPage();

    closeDeleteModal();

    showUndoBar();

    showToast("删除成功");

}
// ===========================
// 撤销删除
// ===========================

function showUndoBar() {

    const bar = document.getElementById("undoBar");

    if (!bar) return;

    bar.style.display = "flex";

    clearTimeout(bar.timer);

    bar.timer = setTimeout(function () {

        bar.style.display = "none";

        deletedRecord = null;

    }, 5000);

}

function undoDelete() {

    if (!deletedRecord) {

        return;

    }

    records.unshift(deletedRecord);

    const record = deletedRecord;

    // 恢复余额
    if (record.type === "收入") {

        if (record.account === "现金") balance.cash += record.money;

        if (record.account === "MoMo") balance.momo += record.money;

        if (record.account === "银行") balance.bank += record.money;

    }

    if (record.type === "支出") {

        if (record.account === "现金") balance.cash -= record.money;

        if (record.account === "MoMo") balance.momo -= record.money;

        if (record.account === "银行") balance.bank -= record.money;

    }

    if (record.type === "提现") {

        if (record.account === "国") {

            balance.cash -= record.money;

        } else {

            balance.cash += record.money;

            if (record.account === "MoMo") balance.momo -= record.money;

            if (record.account === "银行") balance.bank -= record.money;

        }

    }

    deletedRecord = null;

    document.getElementById("undoBar").style.display = "none";

    saveData();

    loadBalance();

    loadStatistics();

    loadHomeRecords();

    loadRecordPage();

    loadBookPage();

    showToast("已恢复");

}

// ===========================
// 类型标签
// ===========================

function getTypeTag(type) {

    switch (type) {

        case "收入":
            return '<span class="type-income">收入</span>';

        case "支出":
            return '<span class="type-expense">支出</span>';

        case "提现":
            return '<span class="type-withdraw">提现</span>';

        default:
            return type;

    }

}

// ===========================
// 备注详情
// ===========================

function showRemark(text) {

    document.getElementById("remarkContent").innerHTML = text;

    document.getElementById("remarkModal").style.display = "flex";

}

function closeRemarkModal() {

    document.getElementById("remarkModal").style.display = "none";

}
// ===========================
// 新增员工
// ===========================

function showEmployeeModal() {

    document.getElementById("employeeName").value = "";

    document.getElementById("employeeSalary").value = "";

    document.getElementById("employeeDays").value = "30";

    document.getElementById("employeeModal").style.display = "flex";

}

function closeEmployeeModal() {

    document.getElementById("employeeModal").style.display = "none";

}

function saveEmployee() {

    const name = document.getElementById("employeeName").value.trim();

    const salary = Number(document.getElementById("employeeSalary").value);

    const days = Number(document.getElementById("employeeDays").value);

    if (name === "") {

        showToast("请输入员工姓名");

        return;

    }

    if (isNaN(salary) || salary < 0) {

        showToast("请输入正确工资");

        return;

    }

    if (isNaN(days) || days <= 0) {

        showToast("请输入正确天数");

        return;

    }

    employees.push({

    name:name,

    baseSalary:salary,

    baseDays:days,

    performance:[],

    leave:[],

    advance:[],
      
    salaryHistory:[],

});

    saveData();

    currentEmployee = employees.length - 1;

    closeEmployeeModal();

    renderEmployeeCards();

    showToast("员工新增成功");

}
// ===========================
// 员工模块
// ===========================

// 刷新员工卡片
function renderEmployeeCards() {

    const list = document.getElementById("employeeCardList");
    const content = document.getElementById("employeeContent");

    if (!list || !content) return;

    list.innerHTML = "";

    // 新增员工按钮
    list.innerHTML += `
        <div class="employee-add-card"
             onclick="showEmployeeModal()">
            ＋
        </div>
    `;

    if (employees.length === 0) {

        currentEmployee = -1;

        content.innerHTML = `
            <div class="employee-empty">
                <div class="empty-icon">👷</div>
                <div class="empty-title">暂无员工</div>
                <div class="empty-desc">
                    点击左侧【＋】新增员工
                </div>
            </div>
        `;

        return;
    }

    employees.forEach(function (emp, index) {

        list.innerHTML += `

        <div
            class="employee-item ${index === currentEmployee ? "active" : ""}"
            onclick="selectEmployee(${index})">

            ${emp.name}

        </div>

        `;

    });

    if (currentEmployee < 0) {

        currentEmployee = 0;

    }

    renderEmployeeInfo();

}

// ===========================
// 选择员工
// ===========================

function selectEmployee(index) {

    currentEmployee = index;

    renderEmployeeCards();

}

// ===========================
// 员工详情
// ===========================

function renderEmployeeInfo() {

    const box = document.getElementById("employeeContent");

    if (!box) return;

    if (currentEmployee < 0 || employees.length === 0) {

        box.innerHTML = "";

        return;

    }

    const emp = employees[currentEmployee];
    if (!emp.advance) emp.advance = [];
    if (!emp.performance) emp.performance = [];

    let performance = 0;
    emp.performance.forEach(function (item) {
        performance += item.qty * (item.price || 0);
    });

    let advanceTotal = 0;
    emp.advance.forEach(function (item) {
        advanceTotal += item.money;
    });

    // 数据兼容
    if (!emp.performance) emp.performance = [];
    if (!emp.leave) emp.leave = [];
    if (!emp.advance) emp.advance = [];

    const leaveDays = emp.leave.length;

// 应付工资（扣除预支）
const payable =
    (emp.baseSalary / emp.baseDays) *
    (emp.baseDays - leaveDays)
    + performance
    - advanceTotal;

box.innerHTML = `

<div class="employee-card">

    <h2 class="employee-name">${emp.name}</h2>

    <div class="salary-pay">
        <h3>💰 应付工资</h3>
        <h2>${currencySymbol} ${payable.toFixed(2)}</h2>
    </div>

    <section class="card-box employee-card-box">
        <div class="card salary">
            <h3>基础工资 <span class="edit-icon" onclick="editSalary()">✏️</span></h3>
            <h2>${emp.baseSalary}</h2>
        </div>
        <div class="card performance">
            <h3>基础天数 <span class="edit-icon" onclick="editDays()">✏️</span></h3>
            <h2>${emp.baseDays} 天</h2>
        </div>
        <div class="card days">
            <h3>请假</h3>
            <h2>${leaveDays} 天</h2>
        </div>
    </section>

    <hr>

    <div class="module-title">
        <span>📅 请假</span>
        <button class="module-add" onclick="showLeaveModal()">＋</button>
    </div>
    <div class="records-grid">
        ${emp.leave.length === 0 
            ? "暂无请假记录" 
            : emp.leave.map((item, index) => `
                <div class="leave-item">
                    <span>${item}</span>
                    <button class="leave-delete" onclick="deleteLeave(${index})">✖</button>
                </div>
            `).join('')}
    </div>

    <hr>

<div class="module-title">
    <span>💵 预支</span>
    <button class="module-add" onclick="showAdvanceModal()">＋</button>
</div>

<!-- 预支记录 -->
<div class="records-grid">
${
    emp.advance.length === 0 
    ? "暂无预支记录" 
    : emp.advance.map(function(item, index){
        return `
        <div class="leave-item">
            <span>${item.date} ${currencySymbol}:${item.money}</span>
            <button class="leave-delete" onclick="deleteAdvance(${index})">✖</button>
        </div>
        `;
    }).join("")
}
</div>

<div class="total-text">
    合计预支：${currencySymbol}${advanceTotal.toFixed(2)}
</div>
    <hr>

    <div class="module-title">
        <span>📈 业绩</span>
        <button class="module-add" onclick="showPerformanceModal()">＋</button>
    </div>
    <div class="records-grid">

${
emp.performance.length===0

?

""

:

emp.performance.map((item,index)=>`

<div class="leave-item">

<span>

${item.date.slice(5)}

&nbsp;

${item.qty}件

&nbsp;

${currencySymbol}${(item.qty * (item.price || 0)).toFixed(2)}

</span>

<button
class="leave-delete"
onclick="deletePerformance(${index})">

✖

</button>

</div>

`).join("")

}

</div>
<div class="total-text">

合计业绩：

${emp.performance.reduce((a,b)=>a+b.qty,0)}

件

&nbsp;&nbsp;|

&nbsp;&nbsp;

合计提成：

${currencySymbol}${emp.performance.reduce((a,b)=>a+(b.qty*(b.price||0)),0).toFixed(2)}

</div>

</div>

<button class="save-btn big-btn" onclick="paySalary()">🟢 结算工资</button>
<button class="danger-btn big-btn" onclick="deleteEmployee()">🔴 删除员工</button>
<hr>
`;
}
// ===========================
// 修改工资
// ===========================

function editSalary() {

    if (currentEmployee < 0) return;

    const value = prompt(
        "请输入新的基础工资",
        employees[currentEmployee].baseSalary
    );

    if (value === null) return;

    const salary = Number(value);

    if (isNaN(salary) || salary < 0) {

        showToast("工资输入错误");

        return;

    }

    employees[currentEmployee].baseSalary = salary;

    saveData();

    renderEmployeeInfo();

    showToast("工资修改成功");

}

// ===========================
// 修改基础天数
// ===========================

function editDays() {

    if (currentEmployee < 0) return;

    const value = prompt(
        "请输入基础天数",
        employees[currentEmployee].baseDays
    );

    if (value === null) return;

    const days = Number(value);

    if (isNaN(days) || days <= 0) {

        showToast("请输入正确天数");

        return;

    }

    employees[currentEmployee].baseDays = days;

    saveData();

    renderEmployeeInfo();

    showToast("基础天数已更新");

}

// ===========================
// 删除员工
// ===========================

function deleteEmployee() {

    if (currentEmployee < 0) return;

    showConfirm(
        "删除员工",
        "确定删除该员工？",
        function () {

            employees.splice(currentEmployee, 1);

            saveData();

            if (employees.length === 0) {

                currentEmployee = -1;

            } else {

                currentEmployee = 0;

            }

            renderEmployeeCards();

            showToast("员工已删除");

        }
    );

}

// ===========================
// 请假
// ===========================

function showLeaveModal() {

    document.getElementById("leaveDate").value = "";

    document.getElementById("leaveModal").style.display = "flex";

}

function closeLeaveModal() {

    document.getElementById("leaveModal").style.display = "none";

}

function saveLeave() {
    const dateInput = document.getElementById("leaveDate").value;
    if (!dateInput) {
        showToast("请选择日期");
        return;
    }

    // 转换为 MM-DD 格式
    const dateObj = new Date(dateInput);
    const formattedDate = String(dateObj.getMonth() + 1).padStart(2, '0') + '-' +
                          String(dateObj.getDate()).padStart(2, '0');

    employees[currentEmployee].leave.push(formattedDate);
    employees[currentEmployee].leave.sort();

    saveData();
    closeLeaveModal();
    renderEmployeeInfo();
    showToast("请假保存成功");
}
// ===========================
// 预支
// ===========================

function showAdvanceModal() {

    document.getElementById("advanceMoney").value = "";

    document.getElementById("advanceModal").style.display = "flex";

}

function closeAdvanceModal() {

    document.getElementById("advanceModal").style.display = "none";

}
function saveAdvance(){
    const money = Number(document.getElementById("advanceMoney").value);

    if(isNaN(money) || money <= 0){
        showToast("请输入正确金额");
        return;
    }

    // 生成 MM-DD 格式日期
    const now = new Date();
    const formattedDate = String(now.getMonth() + 1).padStart(2, '0') + '-' +
                          String(now.getDate()).padStart(2, '0');

    employees[currentEmployee].advance.push({
        date: formattedDate,
        money: money
    });

    saveData();
    closeAdvanceModal();
    renderEmployeeInfo();
    showToast("预支保存成功");
}
function showPerformanceModal(){

    document.getElementById("performanceDate").value="";

    document.getElementById("performanceQty").value="";

    document.getElementById("performanceModal").style.display="flex";

}

function closePerformanceModal(){

    document.getElementById("performanceModal").style.display="none";

}

// ===========================
// 删除请假
// ===========================

function deleteLeave(index) {

    showConfirm(
        "删除请假",
        "确定删除该请假记录？",
        function () {

            employees[currentEmployee].leave.splice(index, 1);

            saveData();

            renderEmployeeInfo();

            showToast("删除成功");

        }
    );

}
function deletePerformance(index){

    if(currentEmployee < 0) return;

    confirmCallback = function(){

        employees[currentEmployee].performance.splice(index,1);

        saveData();

        renderEmployeeInfo();

        showToast("业绩已删除");

    };

    document.getElementById("deleteModal").style.display = "flex";

}
// ===========================
// 删除预支
// ===========================

function deleteAdvance(index){

    showConfirm(

        "删除预支",

        "确定删除该预支记录？",

        function(){

            employees[currentEmployee].advance.splice(index,1);

            saveData();

            renderEmployeeInfo();

            showToast("预支已删除");

        }

    );

}

// ===========================
// 通用确认框
// ===========================

function showConfirm(title, text, callback) {

    document.getElementById("confirmTitle").innerText = title;

    document.getElementById("confirmText").innerText = text;

    confirmCallback = callback;

    document.getElementById("confirmModal").style.display = "flex";

}

function closeConfirm() {

    document.getElementById("confirmModal").style.display = "none";

}

document.addEventListener("DOMContentLoaded", function () {

    const btn = document.getElementById("confirmOk");

    if (!btn) return;

    btn.onclick = function () {

        closeConfirm();

        if (confirmCallback) {

            confirmCallback();

        }

    };

});

// ===========================
// 清空所有数据
function clearAllData() {

    showConfirm(

        "清空数据",

        "确定删除所有数据？",

        function () {

            records = [];

            employees = [];

            balance = {

                cash: 0,
                momo: 0,
                bank: 0

            };

            saveData();

            loadBalance();

            loadStatistics();

            loadHomeRecords();

            loadRecordPage();

            loadBookPage();

            renderEmployeeCards();

            showToast("数据已清空");

        }

    );

}
/// ===========================
// 结算工资
// ===========================

function paySalary(){
    showToast("进入结算流程...");   // 先测试是否进入

    if(currentEmployee < 0){
        showToast("请先选择员工");
        return;
    }

    const emp = employees[currentEmployee];

    let performanceMoney = 0;
    if (emp.performance) {
        emp.performance.forEach(function(item){
            if(item.price){
                performanceMoney += item.qty * item.price;
            }
        });
    }

    let advanceTotal = 0;
    if (emp.advance) {
        emp.advance.forEach(function(item){
            advanceTotal += item.money;
        });
    }

    const leaveDays = emp.leave ? emp.leave.length : 0;

    const salary = (emp.baseSalary / emp.baseDays) * (emp.baseDays - leaveDays);
    const finalSalary = salary + performanceMoney - advanceTotal;

    if (finalSalary <= 0) {
        showToast("应付工资为0");
        return;
    }

    currentPaySalaryAmount = finalSalary;
    currentPayEmployeeName = emp.name || "未知员工";

    // 显示支付弹窗
    const modal = document.getElementById("salaryPayModal");
    if (modal) {
        document.getElementById("salaryPayAccount").selectedIndex = 0;
        modal.style.display = "flex";
        showToast("请选择支付方式");
    } else {
        showToast("支付弹窗未找到");
    }
}
// ===========================
// 员工页面切换 & 工资记录卡片
// ===========================

function switchEmployeeTab(tab) {
    const tabs = document.querySelectorAll('.employee-tab');
    tabs.forEach(t => t.classList.remove('active'));
    
    if (tab === 'info') {
        if (tabs.length > 0) tabs[0].classList.add('active');
        renderEmployeeInfo();
    } else if (tab === 'record') {
        if (tabs.length > 1) tabs[1].classList.add('active');
        renderSalaryRecords();
    }
}

function renderSalaryRecords() {
    const box = document.getElementById("employeeContent");
    if (!box) return;

    let html = `
        <div style="margin-bottom:15px;">
            <h2 style="color:#27ae60; margin:0 0 5px 0;">📋 工资记录</h2>
            <p style="color:#666; margin:0;">历史工资发放记录</p>
        </div>
        
        <div class="search-box" style="margin-bottom:15px;">
            <input id="searchSalaryEmployee" type="text" 
                   placeholder="输入员工姓名搜索..." onkeyup="filterSalaryRecords()">
        </div>
        
        <div id="salaryCardsContainer" class="salary-cards-grid"></div>
    `;

    box.innerHTML = html;
    filterSalaryRecords();
}

function filterSalaryRecords() {
    const keyword = document.getElementById("searchSalaryEmployee") 
        ? document.getElementById("searchSalaryEmployee").value.trim().toLowerCase() 
        : "";
    
    const container = document.getElementById("salaryCardsContainer");
    if (!container) return;

    container.innerHTML = "";

    let filtered = salaryRecords || [];
    if (keyword) {
        filtered = filtered.filter(item => 
            (item.employee || "").toLowerCase().includes(keyword)
        );
    }

    if (filtered.length === 0) {
        container.innerHTML = `<p style="text-align:center; color:#888; padding:40px 20px;">暂无工资记录</p>`;
        return;
    }

    filtered.forEach(item => {
        const cardHTML = `
            <div class="salary-card">
                <div class="salary-date">📅 ${item.date}</div>
                <div class="salary-employee">👤 ${item.employee}</div>
                
                <div class="salary-detail">
                    <span>💰 基础工资</span>
                    <span>₵${(item.baseSalary || 0).toFixed(2)}</span>
                </div>
                
<div class="salary-detail">
    <span>📈 业绩</span>
    <span>${item.performanceQty || 0}件 ₵ ${(item.performanceMoney || 0).toFixed(2)}</span>
</div>
      
                <div class="salary-detail">
                    <span>🛌 请假</span>
                    <span>${item.leaveDays || 0}天</span>
                </div>
                <div class="salary-detail">
                    <span>💵 预支</span>
                    <span>₵${(item.advanceTotal || 0).toFixed(2)}</span>
                </div>
                
                <div class="salary-total">
                    <div>🧾 应付工资</div>
                    <div class="salary-amount">${currencySymbol}${(item.amount || 0).toFixed(2)}</div>
                </div>
                
                <div class="salary-actions">
                    <button class="edit-btn" onclick="editSalaryRecord(${item.id})">✏️ 编辑</button>
                    <button class="delete-btn" onclick="deleteSalaryRecord(${item.id})">🗑 删除</button>
                </div>
            </div>
        `;
        container.innerHTML += cardHTML;
    });
}
function savePerformance(){
const date = document.getElementById("performanceDate").value;

const qty = Number(document.getElementById("performanceQty").value);

const price = Number(document.getElementById("performancePrice").value) || 0;

    if (!date) {
        showToast("请选择日期");
        return;
    }
    if (isNaN(qty) || qty <= 0) {
        showToast("请输入正确件数");
        return;
    }

    if (!employees[currentEmployee].performance) {
        employees[currentEmployee].performance = [];
    }

    employees[currentEmployee].performance.push({
        date: date,
        qty: qty,
        price: price
    });

    saveData();
    closePerformanceModal();
    renderEmployeeInfo();
    showToast("业绩保存成功");
}
// ===========================
// 工资支付弹窗控制
// ===========================

function closeSalaryPayModal() {
    document.getElementById("salaryPayModal").style.display = "none";
}

function confirmSalaryPay() {
    const account = document.getElementById("salaryPayAccount").value;
    const amount = currentPaySalaryAmount;

    if (account === "现金" && balance.cash < amount) {
        showToast("现金余额不足");
        return;
    }
    if (account === "MoMo" && balance.momo < amount) {
        showToast("MoMo余额不足");
        return;
    }
    if (account === "银行" && balance.bank < amount) {
        showToast("银行余额不足");
        return;
    }

    // 扣除余额
    if (account === "现金") balance.cash -= amount;
    else if (account === "MoMo") balance.momo -= amount;
    else if (account === "银行") balance.bank -= amount;

    const now = new Date();
    const date = now.getFullYear() + "-" + 
                 String(now.getMonth() + 1).padStart(2, '0') + "-" + 
                 String(now.getDate()).padStart(2, '0');

    const emp = employees[currentEmployee];

    // 计算详细数据
    let performanceMoney = 0;
    let performanceQty = 0;
    if (emp.performance) {
        emp.performance.forEach(item => {
            performanceQty += item.qty;
            if (item.price) performanceMoney += item.qty * item.price;
        });
    }
    const advanceTotal = emp.advance ? emp.advance.reduce((sum, item) => sum + item.money, 0) : 0;
    const leaveDays = emp.leave ? emp.leave.length : 0;

    // 记录到流水
    records.unshift({
        id: Date.now(),
        date: date,
        type: "支出",
        account: account,
        money: amount,
        remark: "工资结算 - " + currentPayEmployeeName,
        category: "工资"
    });

    // 记录到工资记录（带完整信息）
    if (!salaryRecords) salaryRecords = [];
    salaryRecords.unshift({
        id: Date.now(),
        date: date,
        employee: currentPayEmployeeName,
        amount: amount,
        account: account,
        baseSalary: emp.baseSalary || 0,
        performanceQty: performanceQty,
        performanceMoney: performanceMoney,
        leaveDays: leaveDays,
        advanceTotal: advanceTotal
    });

    // 清空员工临时数据
    if (emp) {
        emp.performance = [];
        emp.advance = [];
        emp.leave = [];
    }

    saveData();
    closeSalaryPayModal();
    loadBalance();
    loadStatistics();
    loadHomeRecords();
    loadRecordPage();
    loadBookPage();
    renderEmployeeInfo();
    renderSalaryRecords();   // 刷新卡片
    showToast("工资结算成功！");
}
// ===========================
// 工资记录 - 编辑 & 删除
// ===========================

function deleteSalaryRecord(id) {
    if (!confirm("确定删除这条工资记录吗？")) return;

    const index = salaryRecords.findIndex(item => item.id === id);
    if (index === -1) return;

    salaryRecords.splice(index, 1);
    saveData();
    renderSalaryRecords();
    showToast("工资记录已删除");
}

function editSalaryRecord(id) {
    showToast("编辑功能开发中...");
    // 后续可扩展为修改金额等
}
