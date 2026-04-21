const App = (() => {
  const STORAGE_KEY = "bahensawy_inventory_system_v5";
  const LEGACY_STORAGE_KEYS = [
    "bahensawy_inventory_system_v3",
    "bahensawy_inventory_system_v2",
    "bahensawy_inventory_system_v1",
  ];
  const LOW_STOCK_PERCENT = 0.2;
  const NUM_LOCALE = "en-US";
  const DATE_LOCALE = "ar-EG-u-nu-latn";
  const BRAND_IMAGE = new URL("5.jpg", window.location.href).href;

  const elements = {};
  const defaultData = createDefaultData();
  const state = loadState();
  const derivedState = {
    orderRows: null,
    returnRows: null,
    lastSavedOrderId: null,
  };

  function init() {
    ensureDynamicLayout();
    cacheElements();
    bindEvents();
    seedDemoDataIfNeeded();
    setDefaultDates();
    renderAll();
  }

  function ensureDynamicLayout() {
    document.querySelectorAll("#invoices .report-card").forEach((node) => node.remove());
    hydrateStaticLabels();

    const reportsGrid = document.querySelector("#reports .reports-grid");
    if (reportsGrid && !reportsGrid.querySelector('[data-report-card="returns"]')) {
      const card = document.createElement("article");
      card.className = "report-card";
      card.dataset.reportCard = "returns";
      card.innerHTML = `
        <div class="card-head">
          <div>
            <h4>تقرير المرتجعات</h4>
            <p class="muted">يُنشأ فقط عند الطباعة أو تنزيل PDF</p>
          </div>
          <div class="row-actions">
            <button class="ghost-btn pdf-btn" data-report="returns" type="button">
              <i class="fa-solid fa-file-pdf"></i>
              تنزيل PDF
            </button>
            <button class="ghost-btn print-btn" data-report="returns" type="button">
              <i class="fa-solid fa-print"></i>
              طباعة
            </button>
          </div>
        </div>
        <div id="returnsReportContentMain" class="report-placeholder">اضغط على أحد الأزرار لإعداد التقرير.</div>
      `;
      reportsGrid.appendChild(card);
    }
  }

  function hydrateStaticLabels() {
    const invoiceNav = document.querySelector('.nav-link[data-section="invoices"] span');
    if (invoiceNav) invoiceNav.textContent = "الفواتير";

    const orderPanel = document.getElementById("orderPrintPanel");
    if (orderPanel) {
      const title = orderPanel.querySelector("h3");
      const hint = orderPanel.querySelector("#orderPrintHint");
      const buttonText = orderPanel.querySelector("#printLastOrderBtn");
      if (title) title.textContent = "طباعة آخر طلبية";
      if (hint) hint.textContent = "سيظهر هنا زر الطباعة بعد حفظ الطلبية.";
      if (buttonText) buttonText.lastChild.textContent = " طباعة الطلبية";
    }

    const invoiceSection = document.getElementById("invoices");
    if (!invoiceSection) return;

    const title = invoiceSection.querySelector(".section-toolbar h3");
    const subtitle = invoiceSection.querySelector(".section-toolbar .muted");
    if (title) title.textContent = "إدارة الفواتير";
    if (subtitle) {
      subtitle.textContent = "إنشاء فاتورة كاملة من طلبية عميل مع طباعة وتوقيعات الاعتماد";
    }

    const labels = {
      invoiceClient: "العميل",
      invoiceOrder: "الطلبية",
      invoiceDate: "تاريخ الفاتورة",
      invoiceNotes: "ملاحظات",
    };
    Object.entries(labels).forEach(([id, text]) => {
      const label = invoiceSection.querySelector(`label[for="${id}"]`);
      if (label) label.textContent = text;
    });

    const notesInput = document.getElementById("invoiceNotes");
    if (notesInput) notesInput.placeholder = "ملاحظات إضافية على الفاتورة";

    const invoiceButtons = invoiceSection.querySelectorAll(".row-actions button");
    if (invoiceButtons[0]) invoiceButtons[0].lastChild.textContent = " حفظ الفاتورة";
    if (invoiceButtons[1]) invoiceButtons[1].lastChild.textContent = " طباعة الفاتورة";

    const headers = [
      "رقم الفاتورة",
      "العميل",
      "رقم الطلب",
      "التاريخ",
      "الإجمالي",
      "إجراءات",
    ];
    invoiceSection.querySelectorAll("thead th").forEach((th, index) => {
      if (headers[index]) th.textContent = headers[index];
    });
  }

  function cacheElements() {
    elements.navLinks = [...document.querySelectorAll(".nav-link")];
    elements.sections = [...document.querySelectorAll(".page-section")];
    elements.sidebar = document.getElementById("sidebar");
    elements.sidebarToggle = document.getElementById("sidebarToggle");
    elements.sectionTitle = document.getElementById("sectionTitle");
    elements.todayDate = document.getElementById("todayDate");

    elements.importDataInput = document.getElementById("importDataInput");
    elements.exportDataBtn = document.getElementById("exportDataBtn");
    elements.clearDataBtn = document.getElementById("clearDataBtn");

    elements.inventorySearch = document.getElementById("inventorySearch");
    elements.inventoryTableBody = document.getElementById("inventoryTableBody");
    elements.openAddItemModal = document.getElementById("openAddItemModal");
    elements.openAddReceiptModal = document.getElementById("openAddReceiptModal");

    elements.clientsGrid = document.getElementById("clientsGrid");
    elements.openAddClientModal = document.getElementById("openAddClientModal");

    elements.orderForm = document.getElementById("orderForm");
    elements.orderClient = document.getElementById("orderClient");
    elements.orderDate = document.getElementById("orderDate");
    elements.orderItemsContainer = document.getElementById("orderItemsContainer");
    elements.orderSummaryStrip = document.getElementById("orderSummaryStrip");
    elements.ordersTableBody = document.getElementById("ordersTableBody");
    elements.addOrderRowBtn = document.getElementById("addOrderRowBtn");
    elements.orderPrintPanel = document.getElementById("orderPrintPanel");
    elements.orderPrintHint = document.getElementById("orderPrintHint");
    elements.printLastOrderBtn = document.getElementById("printLastOrderBtn");

    elements.invoiceForm = document.getElementById("invoiceForm");
    elements.invoiceClient = document.getElementById("invoiceClient");
    elements.invoiceOrder = document.getElementById("invoiceOrder");
    elements.invoiceDate = document.getElementById("invoiceDate");
    elements.invoiceNotes = document.getElementById("invoiceNotes");
    elements.invoicePreview = document.getElementById("invoicePreview");
    elements.printDraftInvoiceBtn = document.getElementById("printDraftInvoiceBtn");
    elements.invoicesTableBody = document.getElementById("invoicesTableBody");

    elements.statementClientFilter = document.getElementById("statementClientFilter");
    elements.statementItemFilter = document.getElementById("statementItemFilter");
    elements.statementFrom = document.getElementById("statementFrom");
    elements.statementTo = document.getElementById("statementTo");
    elements.statementSummary = document.getElementById("statementSummary");
    elements.statementTableBody = document.getElementById("statementTableBody");

    elements.returnForm = document.getElementById("returnForm");
    elements.returnClient = document.getElementById("returnClient");
    elements.returnOrder = document.getElementById("returnOrder");
    elements.returnDate = document.getElementById("returnDate");
    elements.returnItemsContainer = document.getElementById("returnItemsContainer");
    elements.returnsTableBody = document.getElementById("returnsTableBody");

    elements.reportClientFilter = document.getElementById("reportClientFilter");
    elements.reportItemFilter = document.getElementById("reportItemFilter");
    elements.reportFrom = document.getElementById("reportFrom");
    elements.reportTo = document.getElementById("reportTo");
    elements.stockReportContent = document.getElementById("stockReportContent");
    elements.ordersReportContent = document.getElementById("ordersReportContent");
    elements.clientsReportContent = document.getElementById("clientsReportContent");
    elements.returnsReportContent =
      document.querySelector("#reports #returnsReportContentMain") ||
      document.querySelector("#reports #returnsReportContent") ||
      document.getElementById("returnsReportContent");
    elements.reportRenderRoot = document.getElementById("reportRenderRoot");

    elements.statsGrid = document.getElementById("statsGrid");
    elements.alertsContainer = document.getElementById("alertsContainer");
    elements.recentActivity = document.getElementById("recentActivity");

    elements.modalBackdrop = document.getElementById("modalBackdrop");
    elements.modalTitle = document.getElementById("modalTitle");
    elements.modalSubtitle = document.getElementById("modalSubtitle");
    elements.modalBody = document.getElementById("modalBody");
    elements.closeModalBtn = document.getElementById("closeModalBtn");
    elements.toastContainer = document.getElementById("toastContainer");

    elements.itemModalTemplate = document.getElementById("itemModalTemplate");
    elements.receiptModalTemplate = document.getElementById("receiptModalTemplate");
    elements.clientModalTemplate = document.getElementById("clientModalTemplate");
  }

  function bindEvents() {
    elements.navLinks.forEach((button) =>
      button.addEventListener("click", () => switchSection(button.dataset.section))
    );
    elements.sidebarToggle.addEventListener("click", () =>
      elements.sidebar.classList.toggle("open")
    );

    elements.importDataInput.addEventListener("change", importData);
    elements.exportDataBtn.addEventListener("click", exportData);
    elements.clearDataBtn.addEventListener("click", clearData);

    elements.inventorySearch.addEventListener("input", renderInventoryTable);
    elements.openAddItemModal.addEventListener("click", () => openItemModal());
    elements.openAddReceiptModal.addEventListener("click", () => openReceiptModal());
    elements.openAddClientModal.addEventListener("click", () => openClientModal());

    elements.closeModalBtn.addEventListener("click", closeModal);
    elements.modalBackdrop.addEventListener("click", (event) => {
      if (event.target === elements.modalBackdrop) closeModal();
    });

    elements.addOrderRowBtn.addEventListener("click", () => {
      addOrderRow();
      renderOrderSummary();
    });
    elements.orderForm.addEventListener("submit", handleOrderSubmit);
    elements.printLastOrderBtn.addEventListener("click", printLastSavedOrder);

    elements.invoiceClient.addEventListener("change", handleInvoiceClientChange);
    elements.invoiceOrder.addEventListener("change", updateInvoicePreview);
    elements.invoiceDate.addEventListener("input", updateInvoicePreview);
    elements.invoiceNotes.addEventListener("input", updateInvoicePreview);
    elements.invoiceForm.addEventListener("submit", handleInvoiceSubmit);
    elements.printDraftInvoiceBtn.addEventListener("click", printDraftInvoice);

    elements.returnClient.addEventListener("change", handleReturnClientChange);
    elements.returnOrder.addEventListener("change", renderReturnItems);
    elements.returnForm.addEventListener("submit", handleReturnSubmit);

    [
      elements.statementClientFilter,
      elements.statementItemFilter,
      elements.statementFrom,
      elements.statementTo,
    ].forEach((input) => input.addEventListener("input", renderStatements));

    [
      elements.reportClientFilter,
      elements.reportItemFilter,
      elements.reportFrom,
      elements.reportTo,
    ].forEach((input) => input.addEventListener("input", renderReports));

    document.querySelectorAll(".print-btn").forEach((button) =>
      button.addEventListener("click", () => handleReportAction(button.dataset.report, "print"))
    );
    document.querySelectorAll(".pdf-btn").forEach((button) =>
      button.addEventListener("click", () => handleReportAction(button.dataset.report, "pdf"))
    );
  }

  function renderAll() {
    normalizeState();
    renderHeaderDate();
    renderStats();
    renderAlerts();
    renderRecentActivity();
    renderInventoryTable();
    renderClients();
    renderOrderSelectors();
    ensureOrderRows();
    renderOrderPrintPanel();
    renderOrdersTable();
    renderInvoiceSelectors();
    renderInvoicesTable();
    renderStatementFilters();
    renderStatements();
    renderReturnSelectors();
    renderReturnsTable();
    renderReportFilters();
    renderReports();
  }

  function normalizeState() {
    state.items.forEach((item) => {
      item.sackWeightKg = round(item.sackWeightKg || 0);
      item.openingBalanceKg = round(item.openingBalanceKg || 0);
      item.receivedTotalKg = round(item.receivedTotalKg || 0);
      item.quantityKg = round(item.quantityKg || 0);
      item.currentSacks = round(toSacks(item.quantityKg, item.sackWeightKg));
    });

    state.orders.forEach((order, index) => {
      order.serial = index + 1;
    });

    state.invoices = (state.invoices || []).map((invoice, index) => ({
      id: invoice.id || uid(),
      code: invoice.code || `INV-${String(index + 1).padStart(4, "0")}`,
      clientId: invoice.clientId,
      orderId: invoice.orderId,
      date: invoice.date || isoDate(new Date()),
      notes: invoice.notes || "",
      createdAt: invoice.createdAt || new Date().toISOString(),
      items: (invoice.items || []).map((item) => ({
        itemId: item.itemId,
        sacksCount: Number(item.sacksCount || 0),
        sackWeightKg: round(item.sackWeightKg || 0),
        quantityKg: round(item.quantityKg || 0),
        price: round(item.price || 0),
      })),
    }));

    saveStateThrottled();
  }

  function renderHeaderDate() {
    elements.todayDate.textContent = new Intl.DateTimeFormat(DATE_LOCALE, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  }

  function switchSection(sectionId) {
    elements.navLinks.forEach((button) =>
      button.classList.toggle("active", button.dataset.section === sectionId)
    );
    elements.sections.forEach((section) =>
      section.classList.toggle("active", section.id === sectionId)
    );
    const activeLink = elements.navLinks.find((button) => button.dataset.section === sectionId);
    elements.sectionTitle.textContent = activeLink
      ? activeLink.textContent.trim()
      : "لوحة التحكم";
    elements.sidebar.classList.remove("open");
  }

  function renderStats() {
    const totalCurrentKg = sumBy(state.items, "quantityKg");
    const totalReceivedKg = sumBy(state.items, "receivedTotalKg");
    const cards = [
      ["fa-boxes-stacked", "عدد الأصناف", formatNumber(state.items.length)],
      ["fa-warehouse", "الرصيد الحالي", formatStock(totalCurrentKg, averageSackWeight())],
      ["fa-arrow-down-wide-short", "إجمالي الوارد", formatStock(totalReceivedKg, averageSackWeight())],
      ["fa-users", "عدد العملاء", formatNumber(state.clients.length)],
      ["fa-cart-flatbed", "عدد الطلبيات", formatNumber(state.orders.length)],
      [
        "fa-sack-dollar",
        "القيمة التقديرية",
        `${money(state.items.reduce((sum, item) => sum + item.quantityKg * (item.price || 0), 0))} ج.م`,
      ],
    ];

    elements.statsGrid.innerHTML = cards
      .map(
        ([icon, title, value]) => `
          <article class="stat-card">
            <div class="icon-wrap"><i class="fa-solid ${icon}"></i></div>
            <h4>${title}</h4>
            <strong>${value}</strong>
          </article>
        `
      )
      .join("");
  }

  function renderAlerts() {
    const alerts = state.items
      .map((item) => {
        const thresholdKg = Math.max(item.sackWeightKg || 0, item.openingBalanceKg * LOW_STOCK_PERCENT);
        if (item.quantityKg <= 0) {
          return {
            type: "danger",
            title: `نفاد ${item.name}`,
            body: "لا يوجد رصيد متاح حاليًا لهذا الصنف.",
          };
        }
        if (item.quantityKg <= thresholdKg) {
          return {
            type: "warning",
            title: `انخفاض ${item.name}`,
            body: `الرصيد الحالي ${formatStock(item.quantityKg, item.sackWeightKg)} وأقل من الحد المطلوب.`,
          };
        }
        return null;
      })
      .filter(Boolean);

    elements.alertsContainer.innerHTML = alerts.length
      ? alerts
          .map(
            (alert) => `
              <div class="alert-card ${alert.type}">
                <h4>${alert.title}</h4>
                <p>${alert.body}</p>
              </div>
            `
          )
          .join("")
      : emptyState("لا توجد تنبيهات حالية على المخزون.");
  }

  function renderRecentActivity() {
    const activities = [
      ...state.orders.map((order) => ({
        title: `طلب رقم ${formatNumber(order.serial || 0)}`,
        body: `${getClientName(order.clientId)} - ${formatStock(totalOrderKg(order), getAverageOrderSackWeight(order))}`,
        date: order.date,
      })),
      ...state.returns.map((entry) => ({
        title: `مرتجع ${entry.code}`,
        body: `${getClientName(entry.clientId)} - ${formatStock(totalReturnKg(entry), getAverageReturnSackWeight(entry))}`,
        date: entry.date,
      })),
      ...state.receipts.map((receipt) => ({
        title: `وارد ${receipt.code}`,
        body: `${getItemName(receipt.itemId)} - ${formatStock(receipt.totalWeightKg, receipt.sackWeightKg)}`,
        date: receipt.date,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6);

    elements.recentActivity.innerHTML = activities.length
      ? activities
          .map(
            (activity) => `
              <div class="timeline-item">
                <h4>${activity.title}</h4>
                <p>${activity.body}</p>
                <p>${formatDate(activity.date)}</p>
              </div>
            `
          )
          .join("")
      : emptyState("لا توجد حركات مسجلة بعد.");
  }

  function renderInventoryTable() {
    const query = elements.inventorySearch.value.trim().toLowerCase();
    const rows = state.items.filter((item) => item.name.toLowerCase().includes(query));

    if (!rows.length) {
      elements.inventoryTableBody.innerHTML = `<tr><td colspan="9">${emptyState("لا توجد أصناف مطابقة.")}</td></tr>`;
      return;
    }

    const html = rows
      .map((item) => {
        const status = getItemStatus(item);
        return `
          <tr>
            <td>${item.name}</td>
            <td>${formatStock(item.openingBalanceKg, item.sackWeightKg)}</td>
            <td>${formatStock(item.receivedTotalKg, item.sackWeightKg)}</td>
            <td>${formatStock(item.quantityKg, item.sackWeightKg)}</td>
            <td>${item.price ? `${money(item.price)} ج.م` : "غير محدد"}</td>
            <td>${formatNumber(item.currentSacks)}</td>
            <td>${formatNumber(item.sackWeightKg)} كجم</td>
            <td><span class="badge ${status.className}">${status.label}</span></td>
            <td>
              <div class="row-actions">
                <button class="ghost-btn" type="button" data-edit-item="${item.id}">تعديل</button>
                <button class="secondary-btn" type="button" data-receipt-item="${item.id}">وارد</button>
                <button class="danger-btn" type="button" data-delete-item="${item.id}">حذف</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    elements.inventoryTableBody.innerHTML = html;

    elements.inventoryTableBody.querySelectorAll("[data-edit-item]").forEach((button) =>
      button.addEventListener("click", () => openItemModal(button.dataset.editItem))
    );
    elements.inventoryTableBody.querySelectorAll("[data-receipt-item]").forEach((button) =>
      button.addEventListener("click", () => openReceiptModal(button.dataset.receiptItem))
    );
    elements.inventoryTableBody.querySelectorAll("[data-delete-item]").forEach((button) =>
      button.addEventListener("click", () => deleteItem(button.dataset.deleteItem))
    );
  }

  function renderClients() {
    if (!state.clients.length) {
      elements.clientsGrid.innerHTML = emptyState("لا يوجد عملاء مسجلون.");
      return;
    }

    elements.clientsGrid.innerHTML = state.clients
      .map((client) => {
        const orders = state.orders.filter((order) => order.clientId === client.id);
        const returns = state.returns.filter((entry) => entry.clientId === client.id);
        return `
          <article class="client-card">
            <h4>${client.name}</h4>
            <div class="client-meta">
              <span><i class="fa-solid fa-phone"></i> ${client.phone}</span>
              <span><i class="fa-solid fa-cart-flatbed"></i> ${formatNumber(orders.length)} طلبية</span>
              <span><i class="fa-solid fa-arrow-right-from-bracket"></i> ${formatStock(
                orders.reduce((sum, order) => sum + totalOrderKg(order), 0),
                averageSackWeight()
              )} مسحوبات</span>
              <span><i class="fa-solid fa-rotate-left"></i> ${formatStock(
                returns.reduce((sum, entry) => sum + totalReturnKg(entry), 0),
                averageSackWeight()
              )} مرتجعات</span>
            </div>
            <div class="card-actions">
              <button class="ghost-btn" type="button" data-edit-client="${client.id}">تعديل</button>
              <button class="ghost-btn" type="button" data-statement-client="${client.id}">كشف الحساب</button>
              <button class="danger-btn" type="button" data-delete-client="${client.id}">حذف</button>
            </div>
          </article>
        `;
      })
      .join("");

    elements.clientsGrid.querySelectorAll("[data-edit-client]").forEach((button) =>
      button.addEventListener("click", () => openClientModal(button.dataset.editClient))
    );
    elements.clientsGrid.querySelectorAll("[data-statement-client]").forEach((button) =>
      button.addEventListener("click", () => openClientStatement(button.dataset.statementClient))
    );
    elements.clientsGrid.querySelectorAll("[data-delete-client]").forEach((button) =>
      button.addEventListener("click", () => deleteClient(button.dataset.deleteClient))
    );
  }

  function renderOrderSelectors() {
    fillSelect(elements.orderClient, state.clients, "اختر العميل", (client) => client.name);
  }

  function ensureOrderRows() {
    if (!elements.orderItemsContainer.children.length) addOrderRow();
    else syncOrderItemSelects();
  }

  function renderInvoiceSelectors() {
    fillSelect(elements.invoiceClient, state.clients, "اختر العميل", (client) => client.name);
    if (!elements.invoiceDate.value) elements.invoiceDate.value = isoDate(new Date());
    handleInvoiceClientChange();
  }

  function handleInvoiceClientChange() {
    const clientId = elements.invoiceClient.value;
    const orders = state.orders.filter((order) => order.clientId === clientId);
    fillSelect(
      elements.invoiceOrder,
      orders,
      orders.length ? "اختر الطلبية" : "لا توجد طلبيات لهذا العميل",
      (order) => `طلب رقم ${formatNumber(order.serial)} - ${formatDate(order.date)}`
    );
    updateInvoicePreview();
  }

  function addOrderRow() {
    const row = document.createElement("div");
    row.className = "line-item";
    row.innerHTML = `
      <div class="field">
        <label>الصنف</label>
        <select class="order-item-select" required></select>
        <div class="line-meta">سيظهر وزن الشوال والرصيد بعد الاختيار</div>
      </div>
      <div class="field">
        <label>عدد الشوالات</label>
        <input class="order-item-sacks" type="number" min="1" step="1" required />
      </div>
      <button class="danger-btn remove-line-btn" type="button">
        <i class="fa-solid fa-trash"></i>
      </button>
    `;

    row.querySelector(".remove-line-btn").addEventListener("click", () => {
      row.remove();
      if (!elements.orderItemsContainer.children.length) addOrderRow();
      renderOrderSummary();
    });
    row.querySelector(".order-item-select").addEventListener("change", () => {
      updateOrderRowMeta(row);
      renderOrderSummary();
    });
    row.querySelector(".order-item-sacks").addEventListener("input", () => {
      updateOrderRowMeta(row);
      renderOrderSummary();
    });

    elements.orderItemsContainer.appendChild(row);
    syncOrderItemSelects();
    updateOrderRowMeta(row);
  }

  function syncOrderItemSelects() {
    const options = state.items
      .map((item) => `<option value="${item.id}">${item.name}</option>`)
      .join("");

    elements.orderItemsContainer.querySelectorAll(".order-item-select").forEach((select) => {
      const current = select.value;
      select.innerHTML = `<option value="">اختر الصنف</option>${options}`;
      if (current) select.value = current;
    });
  }

  function updateOrderRowMeta(row) {
    const select = row.querySelector(".order-item-select");
    const sacksInput = row.querySelector(".order-item-sacks");
    const meta = row.querySelector(".line-meta");
    const item = getItem(select.value);

    if (!item) {
      meta.textContent = "اختر صنفًا من القائمة";
      return;
    }

    const sacks = Number(sacksInput.value) || 0;
    const qtyKg = round(sacks * item.sackWeightKg);
    meta.textContent = `وزن الشوال: ${formatNumber(item.sackWeightKg)} كجم | الرصيد: ${formatStock(
      item.quantityKg,
      item.sackWeightKg
    )}${sacks ? ` | الكمية: ${formatStock(qtyKg, item.sackWeightKg)}` : ""}`;
  }

  function renderOrderSummary() {
    const items = collectDraftOrderItems();
    const totalSacks = items.reduce((sum, item) => sum + item.sacksCount, 0);
    const totalKg = items.reduce((sum, item) => sum + item.quantityKg, 0);

    elements.orderSummaryStrip.innerHTML = items.length
      ? `
        <span class="summary-pill">عدد الأصناف: ${formatNumber(items.length)}</span>
        <span class="summary-pill">إجمالي الشوالات: ${formatNumber(totalSacks)} شوال</span>
        <span class="summary-pill">إجمالي الكمية: ${formatNumber(totalKg)} كجم</span>
      `
      : "";
  }

  function collectDraftOrderItems() {
    return [...elements.orderItemsContainer.querySelectorAll(".line-item")]
      .map((row) => {
        const itemId = row.querySelector(".order-item-select").value;
        const sacksCount = Number(row.querySelector(".order-item-sacks").value);
        const item = getItem(itemId);
        return {
          itemId,
          sacksCount,
          sackWeightKg: item?.sackWeightKg || 0,
          quantityKg: item ? round(sacksCount * item.sackWeightKg) : 0,
          price: item?.price || 0,
        };
      })
      .filter((line) => line.itemId && line.sacksCount > 0);
  }

  function handleOrderSubmit(event) {
    event.preventDefault();
    const clientId = elements.orderClient.value;
    const date = elements.orderDate.value;
    const items = collectDraftOrderItems();

    if (!clientId || !date || !items.length) {
      toast("برجاء استكمال بيانات الطلبية.", "error");
      return;
    }

    const error = validateOrderItems(items);
    if (error) {
      toast(error, "error");
      return;
    }

    items.forEach((line) => {
      const item = getItem(line.itemId);
      item.quantityKg = round(item.quantityKg - line.quantityKg);
      item.currentSacks = round(toSacks(item.quantityKg, item.sackWeightKg));
      item.updatedAt = new Date().toISOString();
    });

    state.orders.unshift({
      id: uid(),
      serial: state.orders.length + 1,
      clientId,
      date,
      createdAt: new Date().toISOString(),
      items,
    });

    derivedState.lastSavedOrderId = state.orders[0].id;
    reindexOrders();
    saveState();

    elements.orderForm.reset();
    elements.orderDate.value = isoDate(new Date());
    elements.orderItemsContainer.innerHTML = "";
    addOrderRow();
    renderAll();
    toast("تم حفظ الطلبية بنجاح.", "success");
  }

  function validateOrderItems(items) {
    const used = new Set();
    for (const line of items) {
      const item = getItem(line.itemId);
      if (!item) return "تم العثور على صنف غير صالح.";
      if (line.sacksCount <= 0) return "كل صنف يجب أن يحتوي على عدد شوالات صحيح.";
      if (used.has(line.itemId)) return "لا يمكن تكرار نفس الصنف داخل الطلبية.";
      if (line.quantityKg > item.quantityKg) return `الكمية المطلوبة من ${item.name} أكبر من الرصيد المتاح.`;
      used.add(line.itemId);
    }
    return "";
  }

  function renderOrdersTable() {
    if (!state.orders.length) {
      elements.ordersTableBody.innerHTML = `<tr><td colspan="6">${emptyState("لا توجد طلبيات مسجلة.")}</td></tr>`;
      return;
    }

    elements.ordersTableBody.innerHTML = state.orders
      .map(
        (order) => `
          <tr>
            <td>${formatNumber(order.serial)}</td>
            <td>${getClientName(order.clientId)}</td>
            <td>${formatDate(order.date)}</td>
            <td>${formatNumber(order.items.length)}</td>
            <td>${formatStock(totalOrderKg(order), getAverageOrderSackWeight(order))}</td>
            <td>${order.items
              .map(
                (item) =>
                  `${getItemName(item.itemId)} (${formatNumber(item.sacksCount)} شوال / ${formatNumber(
                    item.quantityKg
                  )} كجم)`
              )
              .join("، ")}</td>
          </tr>
        `
      )
      .join("");

    [...elements.ordersTableBody.querySelectorAll("tr")].forEach((row, index) => {
      const order = state.orders[index];
      const detailsCell = row.lastElementChild;
      if (!order || !detailsCell) return;
      detailsCell.insertAdjacentHTML(
        "beforeend",
        `<div class="row-actions"><button class="ghost-btn" type="button" data-print-order="${order.id}">طباعة</button></div>`
      );
    });

    elements.ordersTableBody.querySelectorAll("[data-print-order]").forEach((button) =>
      button.addEventListener("click", () => printOrderById(button.dataset.printOrder))
    );
  }

  function renderOrderPrintPanel() {
    const order = state.orders.find((entry) => entry.id === derivedState.lastSavedOrderId);
    if (!order) {
      elements.orderPrintPanel.classList.add("hidden");
      return;
    }

    elements.orderPrintHint.textContent = `طلبية رقم ${formatNumber(order.serial)} للعميل ${getClientName(order.clientId)} جاهزة للطباعة.`;
    elements.orderPrintPanel.classList.remove("hidden");
  }

  function printLastSavedOrder() {
    if (!derivedState.lastSavedOrderId) {
      toast("لا توجد طلبية محفوظة جديدة للطباعة.", "error");
      return;
    }
    printOrderById(derivedState.lastSavedOrderId);
  }

  function printOrderById(orderId) {
    const order = state.orders.find((entry) => entry.id === orderId);
    if (!order) {
      toast("لم يتم العثور على الطلبية.", "error");
      return;
    }

    printReport(buildOrderReport(order));
  }

  function buildInvoiceDraft() {
    const order = state.orders.find((entry) => entry.id === elements.invoiceOrder.value);
    if (!order) return null;
    return buildInvoicePayload();

    if (reportType === "returns") {
      return {
        title: "تقرير المرتجعات",
        filtersText,
        headers: ["التاريخ", "رقم المرتجع", "رقم الطلب", "العميل", "الصنف", "الكمية"],
        rows: getReturnStatementRows()
          .filter((row) => {
            const clientOk =
              elements.reportClientFilter.value === "all" ||
              row.clientId === elements.reportClientFilter.value;
            const itemOk =
              elements.reportItemFilter.value === "all" ||
              row.itemId === elements.reportItemFilter.value;
            const fromOk =
              !elements.reportFrom.value || new Date(row.date) >= new Date(elements.reportFrom.value);
            const toOk =
              !elements.reportTo.value || new Date(row.date) <= new Date(elements.reportTo.value);
            return clientOk && itemOk && fromOk && toOk;
          })
          .map((row) => [
            formatDate(row.date),
            row.returnCode,
            formatNumber(row.orderSerial),
            row.clientName,
            row.itemName,
            `${formatNumber(row.sacksCount)} شوال / ${formatNumber(row.quantityKg)} كجم`,
          ]),
      };
    }

    return {
      id: uid(),
      code: nextInvoiceCode(),
      clientId: order.clientId,
      orderId: order.id,
      date: elements.invoiceDate.value || isoDate(new Date()),
      notes: elements.invoiceNotes.value.trim(),
      createdAt: new Date().toISOString(),
      items: order.items.map((item) => ({
        itemId: item.itemId,
        sacksCount: item.sacksCount,
        sackWeightKg: item.sackWeightKg,
        quantityKg: item.quantityKg,
        price: round(item.price || 0),
      })),
    };
  }

  function updateInvoicePreview() {
    const invoice = buildInvoicePayload();
    if (!invoice) {
      elements.invoicePreview.innerHTML = emptyState("اختر العميل والطلبية لعرض معاينة الفاتورة.");
      return;
    }

    elements.invoicePreview.innerHTML = buildInvoiceHtml(invoice, false);
  }

  function handleInvoiceSubmit(event) {
    event.preventDefault();
    const invoice = buildInvoicePayload();
    if (!invoice) {
      toast("برجاء اختيار طلبية صالحة لإنشاء الفاتورة.", "error");
      return;
    }

    const existing = state.invoices.find((entry) => entry.orderId === invoice.orderId);
    if (existing) {
      existing.clientId = invoice.clientId;
      existing.date = invoice.date;
      existing.notes = invoice.notes;
      existing.items = invoice.items;
    } else {
      state.invoices.unshift(invoice);
    }

    saveState();
    renderAll();
    toast("تم حفظ الفاتورة بنجاح.", "success");
  }

  function printDraftInvoice() {
    const invoice = buildInvoicePayload();
    if (!invoice) {
      toast("اختر طلبية أولًا لطباعة الفاتورة.", "error");
      return;
    }

    printReport(buildInvoiceReport(invoice), { rawHtml: buildInvoiceHtml(invoice, true) });
  }

  function renderInvoicesTable() {
    if (!state.invoices.length) {
      elements.invoicesTableBody.innerHTML = `<tr><td colspan="6">${emptyState("لا توجد فواتير محفوظة.")}</td></tr>`;
      return;
    }

    elements.invoicesTableBody.innerHTML = state.invoices
      .map(
        (invoice) => `
          <tr>
            <td>${invoice.code}</td>
            <td>${getClientName(invoice.clientId)}</td>
            <td>${formatNumber(getOrderSerial(invoice.orderId))}</td>
            <td>${formatDate(invoice.date)}</td>
            <td>${money(getInvoiceTotal(invoice))} ج.م</td>
            <td><button class="ghost-btn" type="button" data-print-invoice="${invoice.id}">طباعة</button></td>
          </tr>
        `
      )
      .join("");

    elements.invoicesTableBody.querySelectorAll("[data-print-invoice]").forEach((button) =>
      button.addEventListener("click", () => {
        const invoice = state.invoices.find((entry) => entry.id === button.dataset.printInvoice);
        if (!invoice) return;
        printReport(buildInvoiceReport(invoice), { rawHtml: buildInvoiceHtml(invoice, true) });
      })
    );
  }

  function buildInvoicePayload() {
    const order = state.orders.find((entry) => entry.id === elements.invoiceOrder.value);
    if (!order) return null;

    return {
      id: uid(),
      code: nextInvoiceCode(),
      clientId: order.clientId,
      orderId: order.id,
      date: elements.invoiceDate.value || isoDate(new Date()),
      notes: elements.invoiceNotes.value.trim(),
      createdAt: new Date().toISOString(),
      items: order.items.map((item) => ({
        itemId: item.itemId,
        sacksCount: item.sacksCount,
        sackWeightKg: item.sackWeightKg,
        quantityKg: item.quantityKg,
        price: round(item.price || 0),
      })),
    };
  }

  function renderStatementFilters() {
    fillSelect(
      elements.statementClientFilter,
      [{ id: "all", name: "كل العملاء" }, ...state.clients],
      "",
      (entry) => entry.name
    );
    fillSelect(
      elements.statementItemFilter,
      [{ id: "all", name: "كل الأصناف" }, ...state.items],
      "",
      (entry) => entry.name
    );
    if (!elements.statementClientFilter.value) elements.statementClientFilter.value = "all";
    if (!elements.statementItemFilter.value) elements.statementItemFilter.value = "all";
  }

  function renderStatements() {
    const rows = getOrderStatementRows().filter((row) => {
      const clientOk =
        elements.statementClientFilter.value === "all" ||
        row.clientId === elements.statementClientFilter.value;
      const itemOk =
        elements.statementItemFilter.value === "all" ||
        row.itemId === elements.statementItemFilter.value;
      const fromOk =
        !elements.statementFrom.value || new Date(row.date) >= new Date(elements.statementFrom.value);
      const toOk =
        !elements.statementTo.value || new Date(row.date) <= new Date(elements.statementTo.value);
      return clientOk && itemOk && fromOk && toOk;
    });

    elements.statementSummary.innerHTML = `
      <span class="summary-pill">عدد الحركات: ${formatNumber(rows.length)}</span>
      <span class="summary-pill">إجمالي الشوالات: ${formatNumber(
        rows.reduce((sum, row) => sum + row.sacksCount, 0)
      )} شوال</span>
      <span class="summary-pill">بالكيلو: ${formatNumber(
        rows.reduce((sum, row) => sum + row.quantityKg, 0)
      )} كجم</span>
    `;

    if (!rows.length) {
      elements.statementTableBody.innerHTML = `<tr><td colspan="5">${emptyState("لا توجد نتائج للفلاتر الحالية.")}</td></tr>`;
      return;
    }

    elements.statementTableBody.innerHTML = rows
      .map(
        (row) => `
          <tr>
            <td>${formatDate(row.date)}</td>
            <td>${formatNumber(row.orderSerial)}</td>
            <td>${row.itemName}</td>
            <td>${formatNumber(row.sacksCount)} شوال / ${formatNumber(row.quantityKg)} كجم</td>
            <td>${row.clientName}</td>
          </tr>
        `
      )
      .join("");
  }

  function renderReturnSelectors() {
    fillSelect(elements.returnClient, state.clients, "اختر العميل", (client) => client.name);
    handleReturnClientChange();
  }

  function handleReturnClientChange() {
    const clientId = elements.returnClient.value;
    const orders = state.orders.filter((order) => order.clientId === clientId);
    fillSelect(
      elements.returnOrder,
      orders,
      orders.length ? "اختر الطلب" : "لا توجد طلبيات لهذا العميل",
      (order) => `طلب رقم ${formatNumber(order.serial)} - ${formatDate(order.date)}`
    );
    renderReturnItems();
  }

  function renderReturnItems() {
    const order = state.orders.find((entry) => entry.id === elements.returnOrder.value);
    if (!order) {
      elements.returnItemsContainer.innerHTML = emptyState("اختر طلبية لعرض الأصناف القابلة للإرجاع.");
      return;
    }

    const returnedMap = getReturnedMap(order.id);
    elements.returnItemsContainer.innerHTML = order.items
      .map((item) => {
        const returnedSacks = returnedMap[item.itemId]?.sacksCount || 0;
        const allowedSacks = item.sacksCount - returnedSacks;
        if (allowedSacks <= 0) return "";
        return `
          <div class="line-item">
            <div class="field">
              <label>${getItemName(item.itemId)}</label>
              <div class="line-meta">المتاح للإرجاع: ${formatNumber(allowedSacks)} شوال / ${formatNumber(
                allowedSacks * item.sackWeightKg
              )} كجم</div>
            </div>
            <div class="field">
              <label>عدد الشوالات المرتجعة</label>
              <input type="number" class="return-sacks" data-item-id="${item.itemId}" data-max="${allowedSacks}" min="0" max="${allowedSacks}" step="1" value="0" />
            </div>
          </div>
        `;
      })
      .join("") || emptyState("تم إرجاع جميع أصناف هذه الطلبية بالفعل.");
  }

  function handleReturnSubmit(event) {
    event.preventDefault();
    const clientId = elements.returnClient.value;
    const orderId = elements.returnOrder.value;
    const date = elements.returnDate.value;
    const order = state.orders.find((entry) => entry.id === orderId);

    if (!clientId || !order || !date) {
      toast("برجاء اختيار العميل والطلب وتاريخ المرتجع.", "error");
      return;
    }

    const items = [...elements.returnItemsContainer.querySelectorAll(".return-sacks")]
      .map((input) => {
        const orderItem = order.items.find((item) => item.itemId === input.dataset.itemId);
        const sacksCount = Number(input.value);
        const sackWeightKg = orderItem?.sackWeightKg || 0;
        return {
          itemId: input.dataset.itemId,
          sacksCount,
          sackWeightKg,
          quantityKg: round(sacksCount * sackWeightKg),
          max: Number(input.dataset.max),
        };
      })
      .filter((item) => item.sacksCount > 0);

    if (!items.length) {
      toast("أدخل عدد شوالات صحيح لصنف واحد على الأقل.", "error");
      return;
    }

    const invalid = items.find((item) => item.sacksCount > item.max);
    if (invalid) {
      toast(`عدد الشوالات المرتجعة للصنف ${getItemName(invalid.itemId)} أكبر من المسموح.`, "error");
      return;
    }

    items.forEach((line) => {
      const item = getItem(line.itemId);
      item.quantityKg = round(item.quantityKg + line.quantityKg);
      item.currentSacks = round(toSacks(item.quantityKg, item.sackWeightKg));
      item.updatedAt = new Date().toISOString();
    });

    state.returns.unshift({
      id: uid(),
      code: nextReturnCode(),
      clientId,
      orderId,
      date,
      createdAt: new Date().toISOString(),
      items,
    });

    saveState();
    elements.returnForm.reset();
    elements.returnDate.value = isoDate(new Date());
    renderAll();
    toast("تم حفظ المرتجع بنجاح.", "success");
  }

  function renderReturnsTable() {
    if (!state.returns.length) {
      elements.returnsTableBody.innerHTML = `<tr><td colspan="5">${emptyState("لا توجد مرتجعات مسجلة.")}</td></tr>`;
      return;
    }

    elements.returnsTableBody.innerHTML = state.returns
      .map(
        (entry) => `
          <tr>
            <td>${entry.code}</td>
            <td>${getClientName(entry.clientId)}</td>
            <td>${formatNumber(getOrderSerial(entry.orderId))}</td>
            <td>${formatDate(entry.date)}</td>
            <td>${formatStock(totalReturnKg(entry), getAverageReturnSackWeight(entry))}</td>
          </tr>
        `
      )
      .join("");
  }

  function renderReportFilters() {
    fillSelect(
      elements.reportClientFilter,
      [{ id: "all", name: "كل العملاء" }, ...state.clients],
      "",
      (entry) => entry.name
    );
    fillSelect(
      elements.reportItemFilter,
      [{ id: "all", name: "كل الأصناف" }, ...state.items],
      "",
      (entry) => entry.name
    );
    if (!elements.reportClientFilter.value) elements.reportClientFilter.value = "all";
    if (!elements.reportItemFilter.value) elements.reportItemFilter.value = "all";
  }

  function renderReports() {
    const hint = "جاهز للتوليد حسب الفلاتر الحالية.";
    elements.stockReportContent.textContent = hint;
    elements.ordersReportContent.textContent = hint;
    elements.clientsReportContent.textContent = hint;
    elements.returnsReportContent.textContent = hint;
  }

  function handleReportAction(reportType, action) {
    const report = buildReport(reportType);
    if (!report.rows.length) {
      toast("لا توجد بيانات متاحة لهذا التقرير.", "error");
      return;
    }

    if (action === "print") {
      printReport(report);
      return;
    }

    downloadReportPdf(report);
  }

  function buildReport(reportType) {
    const filtersText = buildFiltersText();

    if (reportType === "returns") {
      return {
        title: "تقرير المرتجعات",
        filtersText,
        headers: ["التاريخ", "رقم المرتجع", "رقم الطلب", "العميل", "الصنف", "الكمية"],
        rows: getReturnStatementRows()
          .filter((row) => {
            const clientOk =
              elements.reportClientFilter.value === "all" ||
              row.clientId === elements.reportClientFilter.value;
            const itemOk =
              elements.reportItemFilter.value === "all" ||
              row.itemId === elements.reportItemFilter.value;
            const fromOk =
              !elements.reportFrom.value || new Date(row.date) >= new Date(elements.reportFrom.value);
            const toOk =
              !elements.reportTo.value || new Date(row.date) <= new Date(elements.reportTo.value);
            return clientOk && itemOk && fromOk && toOk;
          })
          .map((row) => [
            formatDate(row.date),
            row.returnCode,
            formatNumber(row.orderSerial),
            row.clientName,
            row.itemName,
            `${formatNumber(row.sacksCount)} شوال / ${formatNumber(row.quantityKg)} كجم`,
          ]),
      };
    }

    if (reportType === "stock") {
      return {
        title: "تقرير المخزون الحالي",
        filtersText,
        headers: ["الصنف", "رصيد أول المدة", "إجمالي الوارد", "الرصيد الحالي", "السعر", "وزن الشوال"],
        rows: state.items
          .filter((item) => {
            return elements.reportItemFilter.value === "all" || item.id === elements.reportItemFilter.value;
          })
          .map((item) => [
            item.name,
            formatStock(item.openingBalanceKg, item.sackWeightKg),
            formatStock(item.receivedTotalKg, item.sackWeightKg),
            formatStock(item.quantityKg, item.sackWeightKg),
            item.price ? `${money(item.price)} ج.م` : "غير محدد",
            `${formatNumber(item.sackWeightKg)} كجم`,
          ]),
      };
    }

    if (reportType === "orders") {
      return {
        title: "تقرير المسحوبات",
        filtersText,
        headers: ["التاريخ", "رقم الطلب", "العميل", "الصنف", "الكمية"],
        rows: getOrderStatementRows()
          .filter((row) => {
            const clientOk =
              elements.reportClientFilter.value === "all" ||
              row.clientId === elements.reportClientFilter.value;
            const itemOk =
              elements.reportItemFilter.value === "all" ||
              row.itemId === elements.reportItemFilter.value;
            const fromOk =
              !elements.reportFrom.value || new Date(row.date) >= new Date(elements.reportFrom.value);
            const toOk =
              !elements.reportTo.value || new Date(row.date) <= new Date(elements.reportTo.value);
            return clientOk && itemOk && fromOk && toOk;
          })
          .map((row) => [
            formatDate(row.date),
            formatNumber(row.orderSerial),
            row.clientName,
            row.itemName,
            `${formatNumber(row.sacksCount)} شوال / ${formatNumber(row.quantityKg)} كجم`,
          ]),
      };
    }

    return {
      title: "تقرير العملاء",
      filtersText,
      headers: ["العميل", "الهاتف", "عدد الطلبيات", "إجمالي المسحوبات", "إجمالي المرتجعات"],
      rows: state.clients
        .filter((client) => {
          return elements.reportClientFilter.value === "all" || client.id === elements.reportClientFilter.value;
        })
        .map((client) => {
          const orders = state.orders.filter((order) => order.clientId === client.id);
          const returns = state.returns.filter((entry) => entry.clientId === client.id);
          return [
            client.name,
            client.phone,
            formatNumber(orders.length),
            formatStock(orders.reduce((sum, order) => sum + totalOrderKg(order), 0), averageSackWeight()),
            formatStock(returns.reduce((sum, entry) => sum + totalReturnKg(entry), 0), averageSackWeight()),
          ];
        }),
    };
  }

  function buildFiltersText() {
    const clientText =
      elements.reportClientFilter.value === "all"
        ? "كل العملاء"
        : getClientName(elements.reportClientFilter.value);
    const itemText =
      elements.reportItemFilter.value === "all"
        ? "كل الأصناف"
        : getItemName(elements.reportItemFilter.value);
    const fromText = elements.reportFrom.value ? formatDate(elements.reportFrom.value) : "بلا";
    const toText = elements.reportTo.value ? formatDate(elements.reportTo.value) : "بلا";
    return `العميل: ${clientText} | الصنف: ${itemText} | من: ${fromText} | إلى: ${toText}`;
  }

  function printReport(report, options = {}) {
    const popup = window.open("", "_blank", "width=1100,height=800");
    const markup = options.rawHtml || buildReportHtml(report);
    popup.document.write(`
      <html lang="ar" dir="rtl">
        <head>
          <title>${report.title}</title>
          <style>
            body { font-family: Cairo, sans-serif; padding: 28px; color: #24140c; }
            .report-head { display:flex; align-items:center; gap:16px; margin-bottom:18px; }
            .report-head img { width:90px; height:90px; object-fit:cover; border-radius:18px; }
            h1, h2 { margin:0 0 6px; color:#4b2512; }
            p { margin:0 0 12px; color:#6b584d; }
            table { width:100%; border-collapse:collapse; }
            th, td { border:1px solid #ddd; padding:10px; text-align:center; }
            th { background:#efe0ce; }
          </style>
        </head>
        <body>${markup}</body>
      </html>
    `);
    popup.document.close();
    popup.focus();
    popup.print();
  }

  async function downloadReportPdf(report) {
    if (!window.html2canvas || !window.jspdf?.jsPDF) {
      toast("أداة PDF غير متاحة داخل المتصفح الحالي.", "error");
      return;
    }

    elements.reportRenderRoot.innerHTML = buildReportHtml(report);
    const sheet = elements.reportRenderRoot.firstElementChild;
    const canvas = await window.html2canvas(sheet, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });

    const pdf = new window.jspdf.jsPDF("p", "mm", "a4");
    const imgData = canvas.toDataURL("image/png");
    const pageWidth = 210;
    const imgWidth = pageWidth - 10;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 5, 5, imgWidth, imgHeight);
    pdf.save(`${report.title}.pdf`);
    elements.reportRenderRoot.innerHTML = "";
  }

  function buildOrderReport(order) {
    return {
      title: `طلبية رقم ${formatNumber(order.serial)}`,
      filtersText: `العميل: ${getClientName(order.clientId)} | التاريخ: ${formatDate(order.date)}`,
      headers: ["الصنف", "عدد الشوالات", "الكمية", "السعر", "الإجمالي"],
      rows: order.items.map((item) => [
        getItemName(item.itemId),
        formatNumber(item.sacksCount),
        `${formatNumber(item.quantityKg)} كجم`,
        `${money(item.price || 0)} ج.م`,
        `${money(item.quantityKg * (item.price || 0))} ج.م`,
      ]),
    };
  }

  function buildInvoiceReport(invoice) {
    return {
      title: `فاتورة ${invoice.code}`,
      filtersText: `العميل: ${getClientName(invoice.clientId)} | الطلبية: ${formatNumber(
        getOrderSerial(invoice.orderId)
      )} | التاريخ: ${formatDate(invoice.date)}`,
      headers: ["الصنف", "عدد الشوالات", "الكمية", "السعر", "الإجمالي"],
      rows: invoice.items.map((item) => [
        getItemName(item.itemId),
        formatNumber(item.sacksCount),
        `${formatNumber(item.quantityKg)} كجم`,
        `${money(item.price || 0)} ج.م`,
        `${money(item.quantityKg * (item.price || 0))} ج.م`,
      ]),
    };
  }

  function getInvoiceTotal(invoice) {
    return round(invoice.items.reduce((sum, item) => sum + item.quantityKg * (item.price || 0), 0));
  }

  function buildInvoiceHtml(invoice, includeSignatures = true) {
    const totalQty = invoice.items.reduce((sum, item) => sum + item.quantityKg, 0);
    const totalSacks = invoice.items.reduce((sum, item) => sum + item.sacksCount, 0);
    const totalAmount = getInvoiceTotal(invoice);

    return `
      <div class="invoice-sheet" style="font-family:Cairo,sans-serif;background:#fff;padding:20px;display:grid;gap:16px;">
        <div class="report-head" style="display:flex;align-items:center;gap:16px;margin-bottom:6px;">
          <img src="${BRAND_IMAGE}" alt="Bahensawy" style="width:90px;height:90px;object-fit:cover;border-radius:18px;" />
          <div>
            <h2 style="margin:0 0 6px;color:#4b2512;">مصنع البهنساوي</h2>
            <p style="margin:0 0 6px;color:#6b584d;">فاتورة بيع شاملة</p>
            <p style="margin:0;color:#6b584d;">رقم الفاتورة: ${invoice.code}</p>
          </div>
        </div>
        <div class="invoice-meta" style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));">
          <div class="invoice-box" style="padding:14px;border-radius:18px;background:#fffaf4;border:1px solid rgba(111,59,30,.08);"><strong>العميل</strong>${getClientName(invoice.clientId)}</div>
          <div class="invoice-box" style="padding:14px;border-radius:18px;background:#fffaf4;border:1px solid rgba(111,59,30,.08);"><strong>رقم الطلب</strong>${formatNumber(getOrderSerial(invoice.orderId))}</div>
          <div class="invoice-box" style="padding:14px;border-radius:18px;background:#fffaf4;border:1px solid rgba(111,59,30,.08);"><strong>تاريخ الفاتورة</strong>${formatDate(invoice.date)}</div>
          <div class="invoice-box" style="padding:14px;border-radius:18px;background:#fffaf4;border:1px solid rgba(111,59,30,.08);"><strong>ملاحظات</strong>${invoice.notes || "-"}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>
              <th style="border:1px solid #ddd;padding:10px;text-align:center;background:#efe0ce;">الصنف</th>
              <th style="border:1px solid #ddd;padding:10px;text-align:center;background:#efe0ce;">عدد الشوالات</th>
              <th style="border:1px solid #ddd;padding:10px;text-align:center;background:#efe0ce;">الكمية</th>
              <th style="border:1px solid #ddd;padding:10px;text-align:center;background:#efe0ce;">السعر</th>
              <th style="border:1px solid #ddd;padding:10px;text-align:center;background:#efe0ce;">الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items.map((item) => `
              <tr>
                <td style="border:1px solid #ddd;padding:10px;text-align:center;">${getItemName(item.itemId)}</td>
                <td style="border:1px solid #ddd;padding:10px;text-align:center;">${formatNumber(item.sacksCount)}</td>
                <td style="border:1px solid #ddd;padding:10px;text-align:center;">${formatNumber(item.quantityKg)} كجم</td>
                <td style="border:1px solid #ddd;padding:10px;text-align:center;">${money(item.price || 0)} ج.م</td>
                <td style="border:1px solid #ddd;padding:10px;text-align:center;">${money(item.quantityKg * (item.price || 0))} ج.م</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div class="invoice-totals" style="display:flex;gap:12px;flex-wrap:wrap;">
          <span class="summary-pill">عدد الأصناف: ${formatNumber(invoice.items.length)}</span>
          <span class="summary-pill">إجمالي الشوالات: ${formatNumber(totalSacks)}</span>
          <span class="summary-pill">إجمالي الكمية: ${formatNumber(totalQty)} كجم</span>
          <span class="summary-pill">الإجمالي: ${money(totalAmount)} ج.م</span>
        </div>
        ${
          includeSignatures
            ? `<div class="invoice-signatures" style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));">
                <div class="invoice-signature" style="min-height:96px;padding:16px;border-radius:20px;border:1px dashed rgba(111,59,30,.25);background:rgba(255,255,255,.78);"><strong>المدير المسئول</strong><div style="margin-top:36px;">الاسم / التوقيع</div></div>
                <div class="invoice-signature" style="min-height:96px;padding:16px;border-radius:20px;border:1px dashed rgba(111,59,30,.25);background:rgba(255,255,255,.78);"><strong>مدير البن الأخضر</strong><div style="margin-top:36px;">الاسم / التوقيع</div></div>
              </div>`
            : ""
        }
      </div>
    `;
  }

  function buildReportHtml(report) {
    return `
      <div style="font-family:Cairo,sans-serif;background:#fff;padding:20px;">
        <div class="report-head" style="display:flex;align-items:center;gap:16px;margin-bottom:18px;">
          <img src="${BRAND_IMAGE}" alt="مصنع البهنساوي" style="width:90px;height:90px;object-fit:cover;border-radius:18px;" />
          <div>
            <h2 style="margin:0 0 6px;color:#4b2512;">مصنع البهنساوي</h2>
            <p style="margin:0 0 8px;color:#6b584d;">${report.title}</p>
            <p style="margin:0;color:#6b584d;">${report.filtersText}</p>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>${report.headers
              .map(
                (header) =>
                  `<th style="border:1px solid #ddd;padding:10px;text-align:center;background:#efe0ce;">${header}</th>`
              )
              .join("")}</tr>
          </thead>
          <tbody>
            ${report.rows
              .map(
                (row) =>
                  `<tr>${row
                    .map(
                      (cell) =>
                        `<td style="border:1px solid #ddd;padding:10px;text-align:center;">${cell}</td>`
                    )
                    .join("")}</tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function openItemModal(itemId = null) {
    const item = itemId ? getItem(itemId) : null;
    const isEdit = Boolean(itemId);
    const fragment = elements.itemModalTemplate.content.cloneNode(true);
    const form = fragment.querySelector("#itemModalForm");
    const nameInput = form.querySelector("#itemName");
    const priceInput = form.querySelector("#itemPrice");
    const sacksInput = form.querySelector("#itemSacksCount");
    const sackWeightInput = form.querySelector("#itemSackWeight");
    const totalWeightInput = form.querySelector("#itemTotalWeight");
    const infoBox = form.querySelector("#itemModalInfo");

    elements.modalTitle.textContent = isEdit ? "تعديل صنف" : "إضافة صنف جديد";
    elements.modalSubtitle.textContent = isEdit
      ? "يمكن تعديل بيانات الصنف الأساسية فقط."
      : "أدخل عدد الشوالات ووزن الشوال وسيتم حساب الوزن تلقائيًا.";

    nameInput.value = item?.name || "";
    priceInput.value = item?.price ?? "";
    sacksInput.value = item ? formatNumber(item.openingBalanceKg / item.sackWeightKg) : "";
    sackWeightInput.value = item?.sackWeightKg ?? "";
    totalWeightInput.value = item?.openingBalanceKg ?? "";

    if (isEdit) {
      sacksInput.disabled = true;
      totalWeightInput.disabled = true;
      infoBox.innerHTML = `
        <div class="summary-strip">
          <span class="summary-pill">رصيد أول المدة: ${formatStock(item.openingBalanceKg, item.sackWeightKg)}</span>
          <span class="summary-pill">إجمالي الوارد: ${formatStock(item.receivedTotalKg, item.sackWeightKg)}</span>
          <span class="summary-pill">الرصيد الحالي: ${formatStock(item.quantityKg, item.sackWeightKg)}</span>
        </div>
      `;
    }

    const refresh = () => {
      const sacks = Number(sacksInput.value) || 0;
      const weight = Number(sackWeightInput.value) || 0;
      totalWeightInput.value = round(sacks * weight);
    };

    sacksInput.addEventListener("input", refresh);
    sackWeightInput.addEventListener("input", refresh);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const payload = {
        name: nameInput.value.trim(),
        price: priceInput.value ? round(Number(priceInput.value)) : null,
        sackWeightKg: round(Number(sackWeightInput.value)),
        openingBalanceKg: round(Number(totalWeightInput.value)),
      };

      if (!payload.name || payload.sackWeightKg <= 0) {
        toast("برجاء إدخال بيانات صحيحة للصنف.", "error");
        return;
      }

      const duplicate = state.items.find(
        (entry) =>
          entry.name.trim().toLowerCase() === payload.name.toLowerCase() && entry.id !== itemId
      );
      if (duplicate) {
        toast("يوجد صنف بنفس الاسم بالفعل.", "error");
        return;
      }

      if (isEdit) {
        item.name = payload.name;
        item.price = payload.price;
        item.sackWeightKg = payload.sackWeightKg;
        item.currentSacks = round(toSacks(item.quantityKg, item.sackWeightKg));
      } else {
        state.items.unshift({
          id: uid(),
          name: payload.name,
          price: payload.price,
          sackWeightKg: payload.sackWeightKg,
          openingBalanceKg: payload.openingBalanceKg,
          receivedTotalKg: 0,
          quantityKg: payload.openingBalanceKg,
          currentSacks: round(toSacks(payload.openingBalanceKg, payload.sackWeightKg)),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      saveState();
      closeModal();
      renderAll();
      toast("تم حفظ الصنف بنجاح.", "success");
    });

    openModal(fragment);
  }

  function openReceiptModal(itemId = null) {
    if (!state.items.length) {
      toast("أضف صنفًا أولًا قبل تسجيل الوارد.", "error");
      return;
    }

    const fragment = elements.receiptModalTemplate.content.cloneNode(true);
    const form = fragment.querySelector("#receiptModalForm");
    const itemSelect = form.querySelector("#receiptItemId");
    const sacksInput = form.querySelector("#receiptSacksCount");
    const sackWeightInput = form.querySelector("#receiptSackWeight");
    const totalWeightInput = form.querySelector("#receiptTotalWeight");
    const dateInput = form.querySelector("#receiptDate");

    fillSelect(itemSelect, state.items, "اختر الصنف", (item) => item.name);
    if (itemId) itemSelect.value = itemId;
    dateInput.value = isoDate(new Date());

    const refresh = () => {
      const selected = getItem(itemSelect.value);
      if (selected && !sackWeightInput.value) sackWeightInput.value = selected.sackWeightKg;
      totalWeightInput.value = round((Number(sacksInput.value) || 0) * (Number(sackWeightInput.value) || 0));
    };

    itemSelect.addEventListener("change", () => {
      sackWeightInput.value = getItem(itemSelect.value)?.sackWeightKg || "";
      refresh();
    });
    sacksInput.addEventListener("input", refresh);
    sackWeightInput.addEventListener("input", refresh);
    refresh();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const item = getItem(itemSelect.value);
      const sacksCount = Number(sacksInput.value);
      const sackWeightKg = round(Number(sackWeightInput.value));
      const totalWeightKg = round(Number(totalWeightInput.value));

      if (!item || sacksCount <= 0 || sackWeightKg <= 0 || totalWeightKg <= 0) {
        toast("بيانات الوارد غير صحيحة.", "error");
        return;
      }

      state.receipts.unshift({
        id: uid(),
        code: nextReceiptCode(),
        itemId: item.id,
        sacksCount,
        sackWeightKg,
        totalWeightKg,
        date: dateInput.value,
        createdAt: new Date().toISOString(),
      });

      item.receivedTotalKg = round(item.receivedTotalKg + totalWeightKg);
      item.quantityKg = round(item.quantityKg + totalWeightKg);
      item.sackWeightKg = sackWeightKg;
      item.currentSacks = round(toSacks(item.quantityKg, item.sackWeightKg));
      item.updatedAt = new Date().toISOString();

      saveState();
      closeModal();
      renderAll();
      toast("تم تسجيل الوارد بنجاح.", "success");
    });

    elements.modalTitle.textContent = "إضافة وارد";
    elements.modalSubtitle.textContent = "الوارد يُسجل بالشوال ويُحسب بالكيلو تلقائيًا.";
    openModal(fragment);
  }

  function openClientModal(clientId = null) {
    const client = clientId ? getClient(clientId) : null;
    const fragment = elements.clientModalTemplate.content.cloneNode(true);
    const form = fragment.querySelector("#clientModalForm");
    const nameInput = form.querySelector("#clientName");
    const phoneInput = form.querySelector("#clientPhone");

    nameInput.value = client?.name || "";
    phoneInput.value = client?.phone || "";

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const payload = {
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
      };

      if (!payload.name || !payload.phone) {
        toast("اسم العميل ورقم الهاتف مطلوبان.", "error");
        return;
      }

      if (clientId) {
        client.name = payload.name;
        client.phone = payload.phone;
      } else {
        state.clients.unshift({
          id: uid(),
          name: payload.name,
          phone: payload.phone,
          createdAt: new Date().toISOString(),
        });
      }

      saveState();
      closeModal();
      renderAll();
      toast("تم حفظ العميل بنجاح.", "success");
    });

    elements.modalTitle.textContent = clientId ? "تعديل عميل" : "إضافة عميل";
    elements.modalSubtitle.textContent = "أدخل الاسم ورقم الهاتف.";
    openModal(fragment);
  }

  function openModal(content) {
    elements.modalBody.innerHTML = "";
    elements.modalBody.appendChild(content);
    elements.modalBackdrop.classList.remove("hidden");
  }

  function closeModal() {
    elements.modalBackdrop.classList.add("hidden");
    elements.modalBody.innerHTML = "";
  }

  function deleteItem(itemId) {
    if (state.orders.some((order) => order.items.some((item) => item.itemId === itemId))) {
      toast("لا يمكن حذف الصنف لأنه مرتبط بطلبيات.", "error");
      return;
    }
    state.items = state.items.filter((item) => item.id !== itemId);
    state.receipts = state.receipts.filter((receipt) => receipt.itemId !== itemId);
    saveState();
    renderAll();
  }

  function deleteClient(clientId) {
    if (state.orders.some((order) => order.clientId === clientId)) {
      toast("لا يمكن حذف العميل لأنه مرتبط بطلبيات.", "error");
      return;
    }
    state.clients = state.clients.filter((client) => client.id !== clientId);
    saveState();
    renderAll();
  }

  function openClientStatement(clientId) {
    switchSection("statements");
    renderStatementFilters();
    elements.statementClientFilter.value = clientId;
    renderStatements();
  }

  function getOrderStatementRows() {
    if (!derivedState.orderRows) {
      derivedState.orderRows = state.orders.flatMap((order) =>
        order.items.map((item) => ({
          orderSerial: order.serial,
          clientId: order.clientId,
          clientName: getClientName(order.clientId),
          itemId: item.itemId,
          itemName: getItemName(item.itemId),
          sacksCount: item.sacksCount,
          quantityKg: item.quantityKg,
          date: order.date,
        }))
      );
    }

    return derivedState.orderRows;
  }

  function getReturnStatementRows() {
    if (!derivedState.returnRows) {
      derivedState.returnRows = state.returns.flatMap((entry) =>
        entry.items.map((item) => ({
          returnCode: entry.code,
          orderSerial: getOrderSerial(entry.orderId),
          clientId: entry.clientId,
          clientName: getClientName(entry.clientId),
          itemId: item.itemId,
          itemName: getItemName(item.itemId),
          sacksCount: item.sacksCount,
          quantityKg: item.quantityKg,
          date: entry.date,
        }))
      );
    }

    return derivedState.returnRows;
  }

  function getReturnedMap(orderId) {
    return state.returns
      .filter((entry) => entry.orderId === orderId)
      .flatMap((entry) => entry.items)
      .reduce((acc, item) => {
        if (!acc[item.itemId]) acc[item.itemId] = { sacksCount: 0, quantityKg: 0 };
        acc[item.itemId].sacksCount += item.sacksCount;
        acc[item.itemId].quantityKg = round(acc[item.itemId].quantityKg + item.quantityKg);
        return acc;
      }, {});
  }

  function fillSelect(select, data, placeholder, labelResolver) {
    const current = select.value;
    select.innerHTML = placeholder ? `<option value="">${placeholder}</option>` : "";
    data.forEach((entry) => {
      const option = document.createElement("option");
      option.value = entry.id;
      option.textContent = labelResolver(entry);
      select.appendChild(option);
    });
    if ([...select.options].some((option) => option.value === current)) {
      select.value = current;
    }
  }

  function setDefaultDates() {
    const today = isoDate(new Date());
    elements.orderDate.value = today;
    elements.returnDate.value = today;
    if (elements.invoiceDate) elements.invoiceDate.value = today;
  }

  function getItemStatus(item) {
    if (item.quantityKg <= 0) return { label: "منتهي", className: "danger" };
    const thresholdKg = Math.max(item.sackWeightKg || 0, item.openingBalanceKg * LOW_STOCK_PERCENT);
    if (item.quantityKg <= thresholdKg) return { label: "منخفض", className: "warning" };
    return { label: "مستقر", className: "success" };
  }

  function createDefaultData() {
    return {
      items: [
        {
          id: uid(),
          name: "البن الأخضر",
          price: 310,
          sackWeightKg: 50,
          openingBalanceKg: 1250,
          receivedTotalKg: 0,
          quantityKg: 1250,
          currentSacks: 25,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: uid(),
          name: "الحبهان",
          price: 980,
          sackWeightKg: 20,
          openingBalanceKg: 80,
          receivedTotalKg: 0,
          quantityKg: 80,
          currentSacks: 4,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      clients: [
        { id: uid(), name: "شركة الرواد للتوزيع", phone: "01000000001", createdAt: new Date().toISOString() },
        { id: uid(), name: "محمصة المدينة", phone: "01000000002", createdAt: new Date().toISOString() },
      ],
      orders: [],
      returns: [],
      receipts: [],
      invoices: [],
    };
  }

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return migrateState(JSON.parse(raw));

    for (const key of LEGACY_STORAGE_KEYS) {
      const legacy = localStorage.getItem(key);
      if (legacy) {
        const migrated = migrateState(JSON.parse(legacy));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
    return structuredClone(defaultData);
  }

  function migrateState(data) {
    const items = (data.items || []).map((item) => {
      const sackWeightKg = round(item.sackWeightKg ?? item.sackWeight ?? 0);
      const openingBalanceKg = round(item.openingBalanceKg ?? item.openingBalance ?? item.quantityKg ?? item.quantity ?? 0);
      const receivedTotalKg = round(item.receivedTotalKg ?? item.receivedTotal ?? 0);
      const quantityKg = round(item.quantityKg ?? item.quantity ?? openingBalanceKg);
      return {
        id: item.id || uid(),
        name: item.name || "صنف",
        price: item.price ?? null,
        sackWeightKg,
        openingBalanceKg,
        receivedTotalKg,
        quantityKg,
        currentSacks: round(toSacks(quantityKg, sackWeightKg)),
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || new Date().toISOString(),
      };
    });

    const orders = (data.orders || []).map((order, index) => ({
      id: order.id || uid(),
      serial: Number(order.serial || order.code || index + 1),
      clientId: order.clientId,
      date: order.date || isoDate(new Date()),
      createdAt: order.createdAt || new Date().toISOString(),
      items: (order.items || []).map((item) => {
        const source = items.find((row) => row.id === item.itemId);
        const sackWeightKg = round(item.sackWeightKg ?? source?.sackWeightKg ?? 0);
        const quantityKg = round(item.quantityKg ?? item.quantity ?? 0);
        return {
          itemId: item.itemId,
          sacksCount: Number(item.sacksCount || toSacks(quantityKg, sackWeightKg)),
          sackWeightKg,
          quantityKg,
          price: item.price || 0,
        };
      }),
    }));

    const returns = (data.returns || []).map((entry, index) => ({
      id: entry.id || uid(),
      code: entry.code || `RET-${String(index + 1).padStart(4, "0")}`,
      clientId: entry.clientId,
      orderId: entry.orderId,
      date: entry.date || isoDate(new Date()),
      createdAt: entry.createdAt || new Date().toISOString(),
      items: (entry.items || []).map((item) => {
        const source = items.find((row) => row.id === item.itemId);
        const sackWeightKg = round(item.sackWeightKg ?? source?.sackWeightKg ?? 0);
        const quantityKg = round(item.quantityKg ?? item.quantity ?? 0);
        return {
          itemId: item.itemId,
          sacksCount: Number(item.sacksCount || toSacks(quantityKg, sackWeightKg)),
          sackWeightKg,
          quantityKg,
        };
      }),
    }));

    const receipts = (data.receipts || []).map((receipt, index) => ({
      id: receipt.id || uid(),
      code: receipt.code || `REC-${String(index + 1).padStart(4, "0")}`,
      itemId: receipt.itemId,
      sacksCount: Number(receipt.sacksCount || 0),
      sackWeightKg: round(receipt.sackWeightKg ?? receipt.sackWeight ?? 0),
      totalWeightKg: round(receipt.totalWeightKg ?? receipt.totalWeight ?? 0),
      date: receipt.date || isoDate(new Date()),
      createdAt: receipt.createdAt || new Date().toISOString(),
    }));

    const invoices = (data.invoices || []).map((invoice, index) => ({
      id: invoice.id || uid(),
      code: invoice.code || `INV-${String(index + 1).padStart(4, "0")}`,
      clientId: invoice.clientId,
      orderId: invoice.orderId,
      date: invoice.date || isoDate(new Date()),
      notes: invoice.notes || "",
      createdAt: invoice.createdAt || new Date().toISOString(),
      items: (invoice.items || []).map((item) => ({
        itemId: item.itemId,
        sacksCount: Number(item.sacksCount || 0),
        sackWeightKg: round(item.sackWeightKg || 0),
        quantityKg: round(item.quantityKg || 0),
        price: round(item.price || 0),
      })),
    }));

    return {
      items,
      clients: data.clients || [],
      orders,
      returns,
      receipts,
      invoices,
    };
  }

  function seedDemoDataIfNeeded() {
    if (state.orders.length || state.items.length < 2 || state.clients.length < 2) return;
    const [clientA, clientB] = state.clients;
    const [itemA, itemB] = state.items;

    state.receipts.unshift({
      id: uid(),
      code: nextReceiptCode(),
      itemId: itemA.id,
      sacksCount: 2,
      sackWeightKg: itemA.sackWeightKg,
      totalWeightKg: round(2 * itemA.sackWeightKg),
      date: isoDate(offsetDate(-4)),
      createdAt: new Date().toISOString(),
    });

    itemA.receivedTotalKg = round(itemA.receivedTotalKg + 2 * itemA.sackWeightKg);
    itemA.quantityKg = round(itemA.quantityKg + 2 * itemA.sackWeightKg);
    itemA.currentSacks = round(toSacks(itemA.quantityKg, itemA.sackWeightKg));

    state.orders.unshift({
      id: uid(),
      serial: 1,
      clientId: clientA.id,
      date: isoDate(offsetDate(-3)),
      createdAt: new Date().toISOString(),
      items: [
        {
          itemId: itemA.id,
          sacksCount: 3,
          sackWeightKg: itemA.sackWeightKg,
          quantityKg: round(3 * itemA.sackWeightKg),
          price: itemA.price || 0,
        },
        {
          itemId: itemB.id,
          sacksCount: 1,
          sackWeightKg: itemB.sackWeightKg,
          quantityKg: round(1 * itemB.sackWeightKg),
          price: itemB.price || 0,
        },
      ],
    });

    state.orders.unshift({
      id: uid(),
      serial: 2,
      clientId: clientB.id,
      date: isoDate(offsetDate(-1)),
      createdAt: new Date().toISOString(),
      items: [
        {
          itemId: itemA.id,
          sacksCount: 2,
          sackWeightKg: itemA.sackWeightKg,
          quantityKg: round(2 * itemA.sackWeightKg),
          price: itemA.price || 0,
        },
      ],
    });

    state.orders.forEach((order) => {
      order.items.forEach((line) => {
        const item = getItem(line.itemId);
        item.quantityKg = round(item.quantityKg - line.quantityKg);
        item.currentSacks = round(toSacks(item.quantityKg, item.sackWeightKg));
      });
    });

    state.returns.unshift({
      id: uid(),
      code: nextReturnCode(),
      clientId: clientA.id,
      orderId: state.orders[state.orders.length - 1]?.id,
      date: isoDate(offsetDate(-2)),
      createdAt: new Date().toISOString(),
      items: [
        {
          itemId: itemB.id,
          sacksCount: 1,
          sackWeightKg: itemB.sackWeightKg,
          quantityKg: round(itemB.sackWeightKg),
        },
      ],
    });

    const returnedItem = getItem(itemB.id);
    returnedItem.quantityKg = round(returnedItem.quantityKg + itemB.sackWeightKg);
    returnedItem.currentSacks = round(toSacks(returnedItem.quantityKg, returnedItem.sackWeightKg));

    reindexOrders();
    saveState();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "bahensawy-data.json";
    link.click();
    URL.revokeObjectURL(link.href);
    toast("تم تنزيل البيانات بنجاح.", "success");
  }

  function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = migrateState(JSON.parse(reader.result));
        state.items = imported.items;
        state.clients = imported.clients;
        state.orders = imported.orders;
        state.returns = imported.returns;
        state.receipts = imported.receipts;
        state.invoices = imported.invoices;
        derivedState.lastSavedOrderId = null;
        reindexOrders();
        saveState();
        renderAll();
        toast("تم استيراد البيانات بنجاح.", "success");
      } catch {
        toast("ملف البيانات غير صالح.", "error");
      } finally {
        elements.importDataInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  function clearData() {
    const confirmed = window.confirm("هل تريد حذف جميع البيانات؟");
    if (!confirmed) return;
    const fresh = createDefaultData();
    state.items = fresh.items;
    state.clients = fresh.clients;
    state.orders = [];
    state.returns = [];
    state.receipts = [];
    state.invoices = [];
    derivedState.lastSavedOrderId = null;
    saveState();
    renderAll();
    toast("تم حذف البيانات وإعادة التهيئة.", "info");
  }

  let saveTimer = null;
  function saveStateThrottled() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => saveState(), 120);
  }

  function saveState() {
    invalidateDerivedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function invalidateDerivedData() {
    derivedState.orderRows = null;
    derivedState.returnRows = null;
  }

  function reindexOrders() {
    state.orders
      .sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date))
      .forEach((order, index) => {
        order.serial = index + 1;
      });
    state.orders.sort((a, b) => b.serial - a.serial);
  }

  function nextReceiptCode() {
    return `REC-${String(state.receipts.length + 1).padStart(4, "0")}`;
  }

  function nextReturnCode() {
    return `RET-${String(state.returns.length + 1).padStart(4, "0")}`;
  }

  function nextInvoiceCode() {
    return `INV-${String(state.invoices.length + 1).padStart(4, "0")}`;
  }

  function getItem(itemId) {
    return state.items.find((item) => item.id === itemId);
  }

  function getItemName(itemId) {
    return getItem(itemId)?.name || "-";
  }

  function getClient(clientId) {
    return state.clients.find((client) => client.id === clientId);
  }

  function getClientName(clientId) {
    return getClient(clientId)?.name || "-";
  }

  function getOrderSerial(orderId) {
    return state.orders.find((order) => order.id === orderId)?.serial || 0;
  }

  function totalOrderKg(order) {
    return round(order.items.reduce((sum, item) => sum + item.quantityKg, 0));
  }

  function totalReturnKg(entry) {
    return round(entry.items.reduce((sum, item) => sum + item.quantityKg, 0));
  }

  function getAverageOrderSackWeight(order) {
    return order.items[0]?.sackWeightKg || averageSackWeight();
  }

  function getAverageReturnSackWeight(entry) {
    return entry.items[0]?.sackWeightKg || averageSackWeight();
  }

  function averageSackWeight() {
    if (!state.items.length) return 50;
    return round(sumBy(state.items, "sackWeightKg") / state.items.length);
  }

  function getOrderStatementRows() {
    return state.orders.flatMap((order) =>
      order.items.map((item) => ({
        orderSerial: order.serial,
        clientId: order.clientId,
        clientName: getClientName(order.clientId),
        itemId: item.itemId,
        itemName: getItemName(item.itemId),
        sacksCount: item.sacksCount,
        quantityKg: item.quantityKg,
        date: order.date,
      }))
    );
  }

  function sumBy(list, key) {
    return round(list.reduce((sum, item) => sum + (Number(item[key]) || 0), 0));
  }

  function toSacks(quantityKg, sackWeightKg) {
    if (!sackWeightKg) return 0;
    return quantityKg / sackWeightKg;
  }

  function formatStock(quantityKg, sackWeightKg) {
    return `${formatNumber(toSacks(quantityKg, sackWeightKg || averageSackWeight()))} شوال / ${formatNumber(
      quantityKg
    )} كجم`;
  }

  function formatNumber(value) {
    return new Intl.NumberFormat(NUM_LOCALE, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }

  function money(value) {
    return formatNumber(round(value));
  }

  function round(value) {
    return Number((Number(value) || 0).toFixed(2));
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat(DATE_LOCALE).format(new Date(value));
  }

  function isoDate(date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  }

  function offsetDate(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  }

  function emptyState(message) {
    return `<div class="empty-state">${message}</div>`;
  }

  function toast(message, type = "info") {
    const node = document.createElement("div");
    node.className = `toast ${type}`;
    node.textContent = message;
    elements.toastContainer.appendChild(node);
    window.setTimeout(() => node.remove(), 3000);
  }

  function uid() {
    return crypto.randomUUID();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", App.init);
