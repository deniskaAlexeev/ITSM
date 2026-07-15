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
    const pct = total > 0 ? Math.round((filled / total) * 100) : 0;
    progressFill.style.width = pct + '%';
  }

  // Listen for input changes
  form.addEventListener('input', updateProgress);
  form.addEventListener('change', updateProgress);

  // ============================================
  // File Upload Handling
  // ============================================
  uploadArea.addEventListener('click', (e) => {
    if (e.target.closest('.preview-remove')) return;
    screenshotInput.click();
  });

  screenshotInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    // Reset so same file can be selected again
    screenshotInput.value = '';
  });

  // Drag & Drop
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea.addEventListener('dragleave', (e) => {
    // Only remove if actually leaving the area
    if (!uploadArea.contains(e.relatedTarget)) {
      uploadArea.classList.remove('drag-over');
    }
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
      if (!file.type.startsWith('image/')) {
        showFieldError(screenshotInput, 'Только изображения разрешены');
        return;
      }
      if (uploadedFiles.length >= maxFiles) {
        showFieldError(screenshotInput, `Максимум ${maxFiles} файлов`);
        return;
      }
      if (file.size > maxSize) {
        showFieldError(screenshotInput, `Файл "${file.name}" превышает 10 МБ`);
        return;
      }
      // Check for duplicates by name + size
      const isDuplicate = uploadedFiles.some(f => f.name === file.name && f.size === file.size);
      if (!isDuplicate) {
        uploadedFiles.push(file);
      }
    });

    renderPreviews();
  }

  function showFieldError(inputEl, message) {
    // Simple toast-like notification
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
      background: #EF4444; color: white; padding: 10px 20px; border-radius: 8px;
      font-size: 14px; font-weight: 500; z-index: 1000; animation: fadeIn 0.3s ease;
      box-shadow: 0 4px 12px rgba(239,68,68,0.3);
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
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
          <button type="button" class="preview-remove" data-index="${index}" title="Удалить">&times;</button>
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
    form.querySelectorAll('.text-input.error, .select-input.error, .text-area.error').forEach(el => {
      el.classList.remove('error');
    });

    // Validate required fields
    const requiredFields = form.querySelectorAll('[required]');
    const missingFields = [];

    requiredFields.forEach(field => {
      if (!field.value || field.value.trim() === '') {
        field.classList.add('error');
        const label = field.closest('.form-group')?.querySelector('.label');
        if (label) {
          const labelText = label.textContent.replace('*', '').replace(/\s+/g, ' ').trim();
          missingFields.push(labelText);
        }
      }
    });

    if (missingFields.length > 0) {
      const firstMissing = form.querySelector('.text-input.error, .select-input.error, .text-area.error');
      if (firstMissing) {
        firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstMissing.focus();
      }
      showError('Заполните все обязательные поля: ' + missingFields.join(', '));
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

      // Send to API
      const API_URL = window.API_URL || '/api/submit';
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData
      });

      let result;
      try {
        result = await response.json();
      } catch (parseErr) {
        throw new Error('Сервер вернул некорректный ответ');
      }

      if (result.success) {
        showSuccess();
      } else {
        if (result.errors && result.errors.length > 0) {
          // Highlight specific fields
          const errorMessages = result.errors.join(', ');
          showError(errorMessages);
        } else {
          showError(result.message || 'Ошибка при отправке заявки');
        }
      }
    } catch (error) {
      console.error('Submission error:', error);
      showError('Не удалось соединиться с сервером. Проверьте интернет-соединение.');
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.retrySubmit = function() {
    form.style.display = 'block';
    document.querySelector('.progress-bar').style.display = 'block';
    errorMessage.style.display = 'none';
    updateProgress();
    // Scroll to first error field
    const firstError = form.querySelector('.text-input.error, .select-input.error, .text-area.error');
    if (firstError) {
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstError.focus();
    }
  };

  // Initialize
  updateProgress();
});
