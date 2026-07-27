document.addEventListener('DOMContentLoaded', () => {
  // State Management
  let entries = [];
  let currentIndex = 0;
  let currentFont = 'bubble';

  // DOM Elements
  const coverView = document.getElementById('cover-view');
  const bookView = document.getElementById('book-view');
  const startBtn = document.getElementById('start-btn');
  const sidebar = document.getElementById('sidebar');
  const drawerBtn = document.getElementById('drawer-btn');
  const closeDrawerBtn = document.getElementById('close-drawer');
  const entriesContainer = document.getElementById('entries-container');
  const sidebarNewBtn = document.getElementById('sidebar-new-btn');

  const titleInput = document.getElementById('entry-title');
  const bodyTextarea = document.getElementById('entry-body');
  const saveEntryBtn = document.getElementById('save-entry-btn');
  const addStickerBtn = document.getElementById('add-sticker-btn');
  const imageUploadInput = document.getElementById('image-upload');

  const pageTimestamp = document.getElementById('page-timestamp');
  const pageNumberDisplay = document.getElementById('page-number-display');
  const prevPageBtn = document.getElementById('prev-page-btn');
  const nextPageBtn = document.getElementById('next-page-btn');

  const polaroid = document.getElementById('polaroid');
  const polaroidImg = document.getElementById('polaroid-img');
  const removeStickerBtn = document.getElementById('remove-sticker-btn');
  const stickerHint = document.getElementById('sticker-hint');

  // Bookmarks
  const bmCover = document.getElementById('bm-cover');
  const bmLatest = document.getElementById('bm-latest');
  const bmNew = document.getElementById('bm-new');

  // Initialize Application
  initParticles();
  fetchEntries();

  // API Call Helpers
  async function fetchEntries() {
    try {
      const res = await fetch('/api/entries');
      entries = await res.json();
      if (entries.length === 0) {
        await createNewEntryOnBackend("Welcome to My Chic Journal!", "Write your dreams, secrets, and daily tea here... ✨");
      } else {
        renderEntriesSidebar();
        loadEntryToEditor(currentIndex);
      }
    } catch (err) {
      console.error("Error fetching entries:", err);
    }
  }

  async function createNewEntryOnBackend(title = "", body = "") {
    try {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, fontStyle: 'bubble', image: '' })
      });
      const newEntry = await res.json();
      entries.push(newEntry);
      currentIndex = entries.length - 1;
      renderEntriesSidebar();
      loadEntryToEditor(currentIndex);
    } catch (err) {
      console.error("Error creating entry:", err);
    }
  }

  // Cover Page Transition
  startBtn.addEventListener('click', openJournal);

  function openJournal() {
    coverView.style.transform = "rotateY(-180deg)";
    coverView.style.opacity = "0";

    setTimeout(() => {
      coverView.style.display = "none";
      bookView.style.display = "grid";
    }, 400);
  }

  // Bookmarks logic
  bmCover.addEventListener('click', () => {
    coverView.style.display = "flex";
    coverView.style.transform = "rotateY(0deg)";
    coverView.style.opacity = "1";
    bookView.style.display = "none";
  });

  bmLatest.addEventListener('click', () => {
    openJournal();
    if (entries.length > 0) {
      currentIndex = entries.length - 1;
      loadEntryToEditor(currentIndex);
    }
  });

  bmNew.addEventListener('click', () => {
    openJournal();
    createNewEntryOnBackend();
  });

  // Editor Operations
  function loadEntryToEditor(index) {
    if (!entries[index]) return;
    const entry = entries[index];

    titleInput.value = entry.title || '';
    bodyTextarea.value = entry.body || '';
    
    const formattedDate = new Date(entry.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    pageTimestamp.innerText = `Date: ${formattedDate !== 'Invalid Date' ? formattedDate : 'Today'}`;
    pageNumberDisplay.innerText = `Page ${index + 1}`;

    if (entry.image) {
      polaroidImg.src = entry.image;
      polaroid.style.display = 'block';
      if (stickerHint) stickerHint.style.display = 'none';
    } else {
      polaroid.style.display = 'none';
      if (stickerHint) stickerHint.style.display = 'block';
    }

    setFontStyle(entry.fontStyle || 'bubble');
  }

  // Font Style Buttons
  document.querySelectorAll('.font-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const selectedFont = e.target.getAttribute('data-font');
      setFontStyle(selectedFont);
    });
  });

  function setFontStyle(styleClass) {
    currentFont = styleClass;
    titleInput.className = `title-input font-style-${styleClass}`;
    bodyTextarea.className = `editor-body font-style-${styleClass}`;

    document.querySelectorAll('.font-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-font') === styleClass);
    });
  }

  // Save Entry
  saveEntryBtn.addEventListener('click', async () => {
    if (!entries[currentIndex]) return;

    const entryId = entries[currentIndex].id;
    const updatedData = {
      title: titleInput.value.trim() || 'Untitled Tea',
      body: bodyTextarea.value,
      fontStyle: currentFont,
      image: polaroid.style.display !== 'none' ? polaroidImg.src : ''
    };

    try {
      const res = await fetch(`/api/entries/${entryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      const savedEntry = await res.json();
      entries[currentIndex] = savedEntry;
      renderEntriesSidebar();
      alert("Journal Page Saved! 💖");
    } catch (err) {
      console.error("Error saving entry:", err);
    }
  });

  // Image Upload Handling
  addStickerBtn.addEventListener('click', () => imageUploadInput.click());

  imageUploadInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.url) {
        polaroidImg.src = data.url;
        polaroid.style.display = 'block';
        if (stickerHint) stickerHint.style.display = 'none';
      }
    } catch (err) {
      console.error("Error uploading image:", err);
    }
  });

  removeStickerBtn.addEventListener('click', () => {
    polaroid.style.display = 'none';
    polaroidImg.src = '';
    if (stickerHint) stickerHint.style.display = 'block';
  });

  // Page Navigation Controls
  prevPageBtn.addEventListener('click', () => {
    if (currentIndex > 0) {
      currentIndex--;
      loadEntryToEditor(currentIndex);
    }
  });

  nextPageBtn.addEventListener('click', () => {
    if (currentIndex < entries.length - 1) {
      currentIndex++;
      loadEntryToEditor(currentIndex);
    }
  });

  // Sidebar Controls
  drawerBtn.addEventListener('click', () => sidebar.classList.add('open'));
  closeDrawerBtn.addEventListener('click', () => sidebar.classList.remove('open'));
  sidebarNewBtn.addEventListener('click', () => {
    sidebar.classList.remove('open');
    createNewEntryOnBackend();
  });

  function renderEntriesSidebar() {
    entriesContainer.innerHTML = '';
    entries.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'entry-item';
      
      const dateStr = new Date(item.timestamp).toLocaleDateString();

      li.innerHTML = `
        <div class="entry-item-info">
          <span class="entry-item-title">${item.title || 'Untitled'}</span>
          <span class="entry-item-date">${dateStr !== 'Invalid Date' ? dateStr : ''}</span>
        </div>
        <button class="delete-btn" title="Delete">✕</button>
      `;

      li.querySelector('.entry-item-info').addEventListener('click', () => {
        currentIndex = idx;
        loadEntryToEditor(currentIndex);
        sidebar.classList.remove('open');
      });

      li.querySelector('.delete-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm("Delete this memory?")) {
          await deleteEntry(item.id, idx);
        }
      });

      entriesContainer.appendChild(li);
    });
  }

  async function deleteEntry(id, index) {
    try {
      await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      entries.splice(index, 1);
      if (entries.length === 0) {
        await createNewEntryOnBackend();
      } else {
        currentIndex = Math.max(0, currentIndex - 1);
        renderEntriesSidebar();
        loadEntryToEditor(currentIndex);
      }
    } catch (err) {
      console.error("Error deleting entry:", err);
    }
  }

  // Draggable Polaroid Functionality
  let isDragging = false, currentX, currentY, initialX, initialY, xOffset = 0, yOffset = 0;

  polaroid.addEventListener("mousedown", dragStart);
  document.addEventListener("mouseup", dragEnd);
  document.addEventListener("mousemove", drag);

  polaroid.addEventListener("touchstart", dragStart, { passive: false });
  document.addEventListener("touchend", dragEnd);
  document.addEventListener("touchmove", drag, { passive: false });

  function dragStart(e) {
    if (e.target === removeStickerBtn) return;
    const clientX = e.type === "touchstart" ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === "touchstart" ? e.touches[0].clientY : e.clientY;

    initialX = clientX - xOffset;
    initialY = clientY - yOffset;

    if (e.target === polaroid || polaroid.contains(e.target)) {
      isDragging = true;
    }
  }

  function dragEnd() {
    initialX = currentX;
    initialY = currentY;
    isDragging = false;
  }

  function drag(e) {
    if (isDragging) {
      e.preventDefault();
      const clientX = e.type === "touchmove" ? e.touches[0].clientX : e.clientX;
      const clientY = e.type === "touchmove" ? e.touches[0].clientY : e.clientY;

      currentX = clientX - initialX;
      currentY = clientY - initialY;
      xOffset = currentX;
      yOffset = currentY;

      polaroid.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(-3deg)`;
    }
  }

  // Floating Background Particles Canvas
  function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const particles = Array.from({ length: 25 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 6 + 3,
      speedY: Math.random() * 0.8 + 0.2,
      opacity: Math.random() * 0.7 + 0.3
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        ctx.fillStyle = `rgba(210, 18, 46, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        p.y -= p.speedY;
        if (p.y < 0) p.y = canvas.height;
      });
      requestAnimationFrame(draw);
    }
    draw();
  }
});