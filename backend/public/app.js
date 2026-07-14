// ============================================
// ITSM Error Report Form - Client Script
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('reportForm');
  const submitBtn = document.getElementById('submitBtn');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnSpinner = submitBtn.querySelector('.btn-spinner');
  const successMessage = document.getElementById('successMessage');
  const errorMessage = document.getElementById('errorMessage');
  const errorText = document.getElementById('errorText');
  const progressFill = document.getElementById('progressFill');

  // File upload state
  let uploadedFiles = [];

  // Elements
  const uploadArea = document.getElementById('uploadArea');
  const screenshotInput = document.getElementById('screenshotInput');
  const uploadPlaceholder = document.getElementById('uploadPlaceholder');
  const uploadPreview = document.getElementById('uploadPreview');

  // ============================================
  // Progress bar calculation
  // ============================================
  function updateProgress() {
    const requiredFields = form.querySelectorAll('[required]');
    let filled = 0;
    requiredFields.forEach(field => {
      if (field.value && field.value.trim() !== '') filled++;
    });
    const total = requiredFields.length;
    const pct = Math.round((filled / total) * 100);
    progressFill.style.width = pct + '%';
  }

  // Listen for input changes
  form.addEventListener('input', updateProgress);
  form.addEventListener('change', updateProgress);

  // ============================================
  // File Upload Handling
  // ============================================
  uploadArea.addEventListener('click', () => {
    screenshotInput.click();
  });

  screenshotInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
  });

  // Drag & Drop
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
  });

  function handleFiles(files) {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const maxFiles = 5;

    Array.from(files).forEach(file => {
      if (!file.type.match(/^image\/(jpeg|jpg|png|gif|webp)$/)) return;
      if (uploadedFiles.length >= maxFiles) return;
      if (file.size > maxSize) {
        alert(`Файл "${file.name}" превышает 10 МБ`);
        return;
      }
      if (!uploadedFiles.find(f => f.name === file.name && f.size === file.size)) {
        uploadedFiles.push(file);
      }
    });

    renderPreviews();
  }

  function renderPreviews() {
    uploadPreview.innerHTML = '';
    uploadPlaceholder.style.display = uploadedFiles.length === 0 ? 'flex' : 'none';

    uploadedFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const item = document.createElement('div');
        item.className = 'preview-item';
        item.innerHTML = `
          <img src="${e.target.result}" alt="Скриншот ${index + 1}">
          <button type="button" class="preview-remove" data-index="${index}">×</button>
        `;
        uploadPreview.appendChild(item);
      };
      reader.readAsDataURL(file);
    });

    // Attach remove handlers
    uploadPreview.querySelectorAll('.preview-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.index);
        uploadedFiles.splice(idx, 1);
        renderPreviews();
      });
    });
  }

  // ============================================
  // Form Submission
  // ============================================
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Clear previous errors
    form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
    form.querySelectorAll('.field-error').forEach(el => el.remove());

    // Validate required fields
    const requiredFields = form.querySelectorAll('[required]');
    const errors = [];

    requiredFields.forEach(field => {
      if (!field.value || field.value.trim() === '') {
        field.classList.add('error');
        errors.push(field.closest('.form-group')?.querySelector('.label')?.textContent?.trim() || 'Поле');
      }
    });

    if (errors.length > 0) {
      showError('Заполните все обязательные поля: ' + errors.slice(0, 3).join(', '));
      return;
    }

    // Show loading state
    setLoading(true);

    try {
      // Build FormData
      const formData = new FormData();
      formData.append('db_version', document.getElementById('db_version').value);
      formData.append('username', document.getElementById('username').value.trim());
      formData.append('user_role', document.getElementById('user_role').value);
      formData.append('interface_name', document.getElementById('interface_name').value.trim());
      formData.append('error_text', document.getElementById('error_text').value.trim());
      formData.append('error_time', document.getElementById('error_time').value);
      formData.append('actions_sequence', document.getElementById('actions_sequence').value.trim());
      formData.append('additional_info', document.getElementById('additional_info').value.trim());

      // Append screenshots
      uploadedFiles.forEach((file, index) => {
        formData.append('screenshots', file);
      });

      // Send to API (use env variable or default to relative path)
      const API_URL = window.API_URL || '/api/submit';
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        showSuccess();
      } else {
        showError(result.errors ? result.errors.join('; ') : result.message || 'Ошибка отправки');
      }
    } catch (error) {
      console.error('Submission error:', error);
      showError('Не удалось подключиться к серверу. Проверьте соединение.');
    } finally {
      setLoading(false);
    }
  });

  // ============================================
  // UI State Helpers
  // ============================================
  function setLoading(loading) {
    submitBtn.disabled = loading;
    btnText.style.display = loading ? 'none' : 'inline';
    btnSpinner.style.display = loading ? 'inline-flex' : 'none';
  }

  function showSuccess() {
    form.style.display = 'none';
    document.querySelector('.progress-bar').style.display = 'none';
    successMessage.style.display = 'block';
  }

  function showError(message) {
    errorText.textContent = message;
    form.style.display = 'none';
    document.querySelector('.progress-bar').style.display = 'none';
    errorMessage.style.display = 'block';
  }

  // Expose to window for button handlers
  window.resetForm = function() {
    form.reset();
    uploadedFiles = [];
    renderPreviews();
    form.style.display = 'block';
    document.querySelector('.progress-bar').style.display = 'block';
    successMessage.style.display = 'none';
    errorMessage.style.display = 'none';
    updateProgress();
  };

  window.retrySubmit = function() {
    form.style.display = 'block';
    document.querySelector('.progress-bar').style.display = 'block';
    errorMessage.style.display = 'none';
    updateProgress();
  };

  // Initialize
  updateProgress();
});
