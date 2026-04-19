let currentExpenses = [];
let chartInstance = null;

const token = localStorage.getItem("token");
if (!token) { document.getElementById("authOverlay").style.display = "flex"; } 
else { document.getElementById("authOverlay").style.display = "none"; fetchExpenses(); }

let isLogin = true;
document.getElementById("toggleAuth").onclick = () => {
    isLogin = !isLogin;
    document.getElementById("authTitle").innerText = isLogin ? "Login to FinanceMe" : "Create Account";
    document.getElementById("authBtn").innerText = isLogin ? "Login" : "Sign Up";
};

document.getElementById("authBtn").onclick = async () => {
    const email = document.getElementById("authEmail").value;
    const password = document.getElementById("authPass").value;
    const res = await fetch(isLogin ? "/login" : "/signup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.token) { localStorage.setItem("token", data.token); location.reload(); }
    else if (res.ok) { alert("Created! Please Login."); location.reload(); }
    else alert("Error: Try Again");
};

async function fetchExpenses() {
    const res = await fetch('/expenses', { headers: { "Authorization": localStorage.getItem("token") } });
    if (res.status === 401) logout();
    currentExpenses = await res.json();
    renderUI(currentExpenses);
}

document.getElementById("expenseForm").onsubmit = async (e) => {
    e.preventDefault();
    const amountVal = document.getElementById("amount").value;
    const cleanAmount = parseFloat(amountVal.replace(/[^0-9.]/g, ''));
    
    if(isNaN(cleanAmount)) return alert("Enter valid number in amount");

    const data = {
        title: document.getElementById("title").value,
        amount: cleanAmount,
        category: document.getElementById("category").value,
        date: document.getElementById("date").value
    };
    
    await fetch('/add-expense', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': localStorage.getItem("token") },
        body: JSON.stringify(data)
    });
    e.target.reset(); fetchExpenses();
};

async function deleteItem(id) {
    await fetch(`/delete-expense/${id}`, { method: 'DELETE' });
    fetchExpenses();
}

function renderUI(expenses) {
    const list = document.getElementById("historyList");
    list.innerHTML = ""; let total = 0, stats = { Food: 0, Travel: 0, Bills: 0, Other: 0 };
    expenses.forEach(item => {
        total += item.amount; stats[item.category] += item.amount;
        list.innerHTML += `<div class="expense-item"><div><b>${item.title}</b><br><small>${item.date}</small></div>
        <div>₹${item.amount.toFixed(2)} <button class="delete-btn" onclick="deleteItem('${item._id}')">✕</button></div></div>`;
    });
    document.getElementById("totalBalance").innerText = `₹${total.toFixed(2)}`;
    document.getElementById("entryCount").innerText = `${expenses.length} Transactions`;
    updateChart(Object.values(stats));
}

function updateChart(vals) {
    const ctx = document.getElementById('myChart').getContext('2d');
    if (chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, { type: 'doughnut', data: { labels: ['Food', 'Travel', 'Bills', 'Other'], datasets: [{ data: vals, backgroundColor: ['#6c5ce7', '#00cec9', '#fab1a0', '#ffeaa7'], borderWidth: 0 }] }, options: { maintainAspectRatio: false } });
}

document.getElementById("themeToggle").onclick = () => document.body.classList.toggle("dark");
document.getElementById("logoutBtn").onclick = logout;
function logout() { localStorage.removeItem("token"); location.reload(); }

document.getElementById("exportCSV").onclick = () => {
    let csv = "Title,Amount,Date\n";
    currentExpenses.forEach(e => csv += `${e.title},${e.amount},${e.date}\n`);
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = "Report.csv"; a.click();



// --- Date Auto-Hyphen Logic ---
const dateInput = document.getElementById('date');

dateInput.addEventListener('input', function (e) {
    let input = e.target.value.replace(/\D/g, ''); // Remove all non-numeric characters
    let formattedDate = '';

    if (input.length > 0) {
        // Add first part (DD)
        formattedDate += input.substring(0, 2);
        
        if (input.length >= 3) {
            // Add hyphen and second part (MM)
            formattedDate += '-' + input.substring(2, 4);
        }
        
        if (input.length >= 5) {
            // Add second hyphen and third part (YYYY)
            formattedDate += '-' + input.substring(4, 8);
        }
    }
    
    e.target.value = formattedDate;
});


};
