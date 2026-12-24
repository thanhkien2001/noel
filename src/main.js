import './styles.css';
import { loadGiftConfig } from './data/loadGifts.js';
import { ChristmasAudio } from './audio/ChristmasAudio.js';
import { ChristmasScene } from './scene/ChristmasScene.js';
import { drawPolaroidArt } from './utils/polaroidArt.js';
import { exportGiftCardImage } from './utils/cardExporter.js';

class ChristmasApp {
  constructor() {
    this.config = null;
    this.audio = null;
    this.scene = null;
    this.activeGift = null;
    this.isOpeningGift = false;
    this.hearthEnabled = true;

    this.voiceAudio = null;
    this.toastTimer = null;

    this._cacheElements();
  }

  _cacheElements() {
    this.el = {
      appLoader: document.getElementById('app-loader'),
      canvas: document.getElementById('scene-canvas'),
      hearthGlow: document.getElementById('hearth-glow'),

      arrivalGate: document.getElementById('arrival-gate'),
      arrivalTitle: document.getElementById('arrival-title'),
      arrivalSubtitle: document.getElementById('arrival-subtitle'),
      btnEnterTree: document.getElementById('btn-enter-tree'),
      btnEnterSilent: document.getElementById('btn-enter-silent'),

      hudTop: document.getElementById('hud-top'),
      hudBottom: document.getElementById('hud-bottom'),
      hudSiteTitle: document.getElementById('hud-site-title'),
      hudSenderSubtitle: document.getElementById('hud-sender-subtitle'),
      openedCounterText: document.getElementById('opened-counter-text'),

      btnPlaylistToggle: document.getElementById('btn-playlist-toggle'),
      trackLabel: document.getElementById('track-label'),
      playlistPopover: document.getElementById('playlist-popover'),
      playlistList: document.getElementById('playlist-list'),
      btnPlaylistNext: document.getElementById('btn-playlist-next'),
      btnMuteToggle: document.getElementById('btn-mute-toggle'),
      muteIcon: document.getElementById('mute-icon'),
      btnHearthToggle: document.getElementById('btn-hearth-toggle'),
      btnShareCopy: document.getElementById('btn-share-copy'),
      btnRandomBox: document.getElementById('btn-random-box'),

      cardOverlay: document.getElementById('card-overlay'),
      cardFlipper: document.getElementById('card-flipper'),
      btnCardCloseFront: document.getElementById('btn-card-close-front'),
      btnCardCloseBack: document.getElementById('btn-card-close-back'),
      cardKickerFront: document.getElementById('card-kicker-front'),
      cardPhotoImg: document.getElementById('card-photo-img'),
      cardPhotoCanvas: document.getElementById('card-photo-canvas'),
      cardPhotoCaption: document.getElementById('card-photo-caption'),
      cardRecipientName: document.getElementById('card-recipient-name'),
      cardSubtitle: document.getElementById('card-subtitle'),
      cardWishBody: document.getElementById('card-wish-body'),
      cardSignature: document.getElementById('card-signature'),
      voicePlayer: document.getElementById('voice-player'),
      btnVoiceToggle: document.getElementById('btn-voice-toggle'),
      voiceBarFill: document.getElementById('voice-bar-fill'),
      btnFlipToBack: document.getElementById('btn-flip-to-back'),
      btnFlipToFront: document.getElementById('btn-flip-to-front'),
      voucherTitle: document.getElementById('voucher-title'),
      voucherDetail: document.getElementById('voucher-detail'),
      voucherCode: document.getElementById('voucher-code'),
      voucherExpiry: document.getElementById('voucher-expiry'),
      cardPsBox: document.getElementById('card-ps-box'),
      cardPsText: document.getElementById('card-ps-text'),

      btnSaveCard: document.getElementById('btn-save-card'),

      toast: document.getElementById('toast')
    };
  }

  async init() {
    this.config = await loadGiftConfig();

    document.title = this.config.siteTitle || 'Giáng Sinh An Lành';
    this.el.hudSiteTitle.textContent = this.config.siteTitle;
    this.el.hudSenderSubtitle.textContent =
      this.config.senderSubtitle || 'Chạm bất kỳ hộp quà bí mật nào trên cây để mở';
    this.el.arrivalTitle.textContent = this.config.siteTitle;
    this.el.arrivalSubtitle.textContent = `Trên cây thông có ${this.config.gifts.length} hộp quà mù đầy màu sắc đang chờ bạn khám phá. Chạm để thắp sáng ánh đèn vàng và mở hộp quà bất ngờ nhé!`;

    this.audio = new ChristmasAudio(this.config.customAudio, (track) => {
      this._syncPlaylistUi(track);
    });

    const sceneReadyPromise = new Promise((resolve) => {
      this._resolveSceneReady = resolve;
    });

    this.scene = new ChristmasScene({
      canvas: this.el.canvas,
      gifts: this.config.gifts,
      callbacks: {
        onReady: () => this._resolveSceneReady?.(),
        onGiftHover: () => this.audio.playHoverBell(),
        onGiftSelect: (gift) => this._openMysteryGiftDirectly(gift),
        onStarClick: () => {
          this.audio.playStarMagic();
          this.showToast(
            this.config.starMessage ||
            'Chúc bạn một mùa Giáng sinh 2026 thật ấm áp và bình an!',
            4500
          );
        }
      }
    });

    this._updateOpenedCounter();
    this._renderPlaylist();
    this._bindEvents();

    // Wait until 3D background has rendered + fonts are ready (with safe max timeout) before showing Arrival Gate
    const fontsReady = document.fonts?.ready
      ? Promise.race([document.fonts.ready, delay(1100)])
      : Promise.resolve();
    const sceneReady = Promise.race([sceneReadyPromise, delay(3500)]);

    await Promise.all([fontsReady, sceneReady]);
    this._revealInitialView();
  }

  _revealInitialView() {
    this.el.arrivalGate.classList.add('is-ready');
    if (this.el.appLoader) {
      this.el.appLoader.classList.add('is-done');
      setTimeout(() => {
        this.el.appLoader?.remove();
      }, 650);
    }
  }

  _renderPlaylist() {
    const tracks = ChristmasAudio.getPlaylist();
    const current = this.audio.getCurrentTrack();
    this.el.trackLabel.textContent = current.title;
    this.el.playlistList.innerHTML = '';

    tracks.forEach((track) => {
      const isCurrent = track.id === current.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `playlist-item${isCurrent ? ' is-playing' : ''}`;
      btn.dataset.trackId = track.id;
      btn.innerHTML = `
        <div>
          <div class="playlist-item-name">${track.title}</div>
          <div class="playlist-item-sub">${track.subtitle}</div>
        </div>
        <span class="playlist-item-state">${isCurrent ? 'Đang phát' : 'Phát'}</span>
      `;
      btn.addEventListener('click', () => {
        const chosen = this.audio.selectTrack(track.id);
        this._syncMuteUi();
        this._syncPlaylistUi(chosen);
        this.showToast(`Đang phát: ${chosen.title}`);
      });
      this.el.playlistList.appendChild(btn);
    });
  }

  _syncPlaylistUi(track) {
    if (!track) return;
    this.el.trackLabel.textContent = track.title;
    this.el.playlistList.querySelectorAll('.playlist-item').forEach((item) => {
      const playing = item.dataset.trackId === track.id;
      item.classList.toggle('is-playing', playing);
      const stateEl = item.querySelector('.playlist-item-state');
      if (stateEl) stateEl.textContent = playing ? 'Đang phát' : 'Phát';
    });
  }

  _closePlaylist() {
    this.el.playlistPopover.classList.add('is-hidden');
  }

  _updateOpenedCounter() {
    const opened = this.scene ? this.scene.openedIds.size : 0;
    const total = this.config.gifts.length;
    this.el.openedCounterText.textContent = `${opened}/${total}`;
  }

  _bindEvents() {
    this.el.btnEnterTree.addEventListener('click', () => this._enterTree(true));
    this.el.btnEnterSilent.addEventListener('click', () => this._enterTree(false));

    this.el.btnPlaylistToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      this.el.playlistPopover.classList.toggle('is-hidden');
    });

    this.el.btnPlaylistNext.addEventListener('click', () => {
      const next = this.audio.nextTrack();
      this._syncMuteUi();
      this._syncPlaylistUi(next);
      this.showToast(`Đang phát: ${next.title}`);
    });

    document.addEventListener('click', (e) => {
      if (
        !this.el.playlistPopover.classList.contains('is-hidden') &&
        !this.el.playlistPopover.contains(e.target) &&
        !this.el.btnPlaylistToggle.contains(e.target)
      ) {
        this._closePlaylist();
      }
    });

    this.el.btnMuteToggle.addEventListener('click', () => {
      const playing = this.audio.toggleMute();
      this._syncMuteUi();
      this.showToast(playing ? 'Đã bật âm thanh Giáng sinh 🔊' : 'Đã tắt âm thanh 🔇');
    });

    this.el.btnHearthToggle.addEventListener('click', () => {
      this.hearthEnabled = !this.hearthEnabled;
      this.scene.setHearthEnabled(this.hearthEnabled);
      this.el.hearthGlow.classList.toggle('is-active', this.hearthEnabled);
      this.el.btnHearthToggle.classList.toggle('is-active', this.hearthEnabled);
      this.showToast(this.hearthEnabled ? 'Đã bật ánh lò sưởi ấm áp' : 'Đã chuyển sang ánh trăng tuyết rơi');
    });

    this.el.btnShareCopy.addEventListener('click', async () => {
      const shareUrl = window.location.href;
      try {
        await navigator.clipboard.writeText(shareUrl);
        this.showToast('Đã sao chép link cây thông để gửi cho bạn bè');
      } catch {
        window.prompt('Sao chép link cây thông Giáng sinh:', shareUrl);
      }
    });

    this.el.btnRandomBox.addEventListener('click', () => {
      if (this.isOpeningGift) return;
      const randomGift = this.scene.pickRandomGift();
      if (randomGift) {
        this._openMysteryGiftDirectly(randomGift);
      }
    });

    // Escape closes greeting card or playlist
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.el.cardOverlay.classList.contains('is-hidden')) {
          this._closeCardToTree();
        } else {
          this._closePlaylist();
        }
      }
    });

    // Greeting card actions
    this.el.btnFlipToBack.addEventListener('click', () => {
      this.audio.playCardFlip();
      this.el.cardFlipper.classList.add('is-flipped');
    });
    this.el.btnFlipToFront.addEventListener('click', () => {
      this.audio.playCardFlip();
      this.el.cardFlipper.classList.remove('is-flipped');
    });

    this.el.btnCardCloseFront.addEventListener('click', () => this._closeCardToTree());
    this.el.btnCardCloseBack.addEventListener('click', () => this._closeCardToTree());
    this.el.cardOverlay.addEventListener('click', (e) => {
      if (e.target === this.el.cardOverlay) this._closeCardToTree();
    });

    this.el.btnSaveCard.addEventListener('click', async () => {
      if (!this.activeGift) return;
      this.el.btnSaveCard.disabled = true;
      try {
        await exportGiftCardImage(this.activeGift, this.config);
        this.showToast('Đã lưu ảnh thiệp kỷ niệm chuẩn Story về máy');
      } catch {
        this.showToast('Không thể xuất ảnh trên trình duyệt này, bạn hãy chụp màn hình nhé!');
      } finally {
        this.el.btnSaveCard.disabled = false;
      }
    });

    this.el.btnVoiceToggle.addEventListener('click', () => this._toggleVoiceNote());
  }

  /* ==================== FLOW TRANSITIONS ==================== */

  async _enterTree(withMusic) {
    await this.audio.start(withMusic);
    this._syncMuteUi();

    this.el.arrivalGate.classList.remove('is-ready');
    this.el.arrivalGate.classList.add('is-leaving');
    this.el.hudTop.classList.remove('is-hidden');
    this.el.hudBottom.classList.remove('is-hidden');

    this.scene.lightUpTree();
    if (withMusic) {
      this.audio.playTreeLightUp();
    }

    setTimeout(() => {
      this.el.arrivalGate.classList.add('is-hidden');
    }, 900);
  }

  _syncMuteUi() {
    this.el.muteIcon.textContent = this.audio.muted ? '🔇' : '🔊';
  }

  _openMysteryGiftDirectly(gift) {
    if (this.isOpeningGift || !gift) return;
    this.isOpeningGift = true;
    this.activeGift = gift;
    this._closePlaylist();
    this.scene.setInteractionEnabled(false);

    // Smooth camera focus onto clicked box + pop lid ajar + golden stardust burst + harp glissando!
    navigator.vibrate?.([24, 35, 42]);
    this.scene.focusGift(gift.id, 0.72);
    this.scene.openGiftVisual(gift.id);
    this.audio.playUnwrapBurst();
    this._updateOpenedCounter();

    // Brief delightful pause so user sees the 3D box lid pop open and golden sparks rise
    setTimeout(() => {
      this._showGreetingCard(gift);
      this.isOpeningGift = false;
    }, 520);
  }

  _showGreetingCard(gift) {
    this._stopVoiceNote();
    this.el.cardFlipper.classList.remove('is-flipped');

    this.el.cardKickerFront.textContent = (gift.label || 'HỘP QUÀ BÍ MẬT').toUpperCase();

    if (gift.photo) {
      this.el.cardPhotoImg.src = gift.photo;
      this.el.cardPhotoImg.classList.remove('is-hidden');
      this.el.cardPhotoCanvas.classList.add('is-hidden');
    } else {
      this.el.cardPhotoImg.classList.add('is-hidden');
      this.el.cardPhotoCanvas.classList.remove('is-hidden');
      drawPolaroidArt(this.el.cardPhotoCanvas, gift.art, gift.color);
    }

    this.el.cardPhotoCaption.textContent = gift.photoCaption || 'Kỷ niệm mùa đông 2026';
    this.el.cardRecipientName.textContent = gift.greeting || 'Gửi người mở trúng hộp quà này,';
    this.el.cardSubtitle.textContent = gift.subtitle || '';
    this.el.cardSubtitle.classList.toggle('is-hidden', !gift.subtitle);

    this.el.cardWishBody.innerHTML = '';
    const paragraphs = Array.isArray(gift.wish) ? gift.wish : [gift.wish];
    paragraphs.forEach((text, i) => {
      const p = document.createElement('p');
      p.className = 'wish-para';
      p.style.animationDelay = `${0.16 + i * 0.2}s`;
      p.textContent = text;
      this.el.cardWishBody.appendChild(p);
    });

    this.el.cardSignature.textContent = `From - ${this.config.senderName || 'Kienct.dev2001'}`;

    if (gift.voiceUrl) {
      this.el.voicePlayer.classList.remove('is-hidden');
      this.el.voiceBarFill.style.width = '0%';
      this.el.btnVoiceToggle.textContent = '▶';
    } else {
      this.el.voicePlayer.classList.add('is-hidden');
    }

    const v = gift.voucher || {
      title: '01 Buổi Hẹn Ấm Áp Cuối Năm',
      detail: 'Chỉ cần nhắn một tin là mình lên kèo ngay nhé!',
      code: 'NOEL-2026',
      expiry: 'Không giới hạn'
    };
    this.el.voucherTitle.textContent = v.title;
    this.el.voucherDetail.textContent = v.detail;
    this.el.voucherCode.textContent = v.code || 'NOEL-2026';
    this.el.voucherExpiry.textContent = v.expiry || 'Không giới hạn';

    if (gift.ps) {
      this.el.cardPsBox.classList.remove('is-hidden');
      this.el.cardPsText.textContent = gift.ps;
    } else {
      this.el.cardPsBox.classList.add('is-hidden');
    }

    this.el.cardOverlay.classList.remove('is-hidden');
    this.el.cardOverlay.scrollTop = 0;
  }

  _toggleVoiceNote() {
    if (!this.activeGift?.voiceUrl) return;
    if (this.voiceAudio && !this.voiceAudio.paused) {
      this.voiceAudio.pause();
      this.audio.setDucking(false);
      this.el.btnVoiceToggle.textContent = '▶';
      return;
    }

    if (!this.voiceAudio || this.voiceAudio.src !== this.activeGift.voiceUrl) {
      this._stopVoiceNote();
      this.voiceAudio = new Audio(this.activeGift.voiceUrl);
      this.voiceAudio.addEventListener('timeupdate', () => {
        if (this.voiceAudio?.duration) {
          const pct = (this.voiceAudio.currentTime / this.voiceAudio.duration) * 100;
          this.el.voiceBarFill.style.width = `${pct.toFixed(1)}%`;
        }
      });
      this.voiceAudio.addEventListener('ended', () => {
        this.audio.setDucking(false);
        this.el.btnVoiceToggle.textContent = '▶';
        this.el.voiceBarFill.style.width = '0%';
      });
    }

    this.audio.setDucking(true);
    this.el.btnVoiceToggle.textContent = '⏸';
    this.voiceAudio.play().catch(() => {
      this.audio.setDucking(false);
      this.el.btnVoiceToggle.textContent = '▶';
      this.showToast('Không thể phát file ghi âm này.');
    });
  }

  _stopVoiceNote() {
    if (this.voiceAudio) {
      this.voiceAudio.pause();
      this.voiceAudio.currentTime = 0;
      this.voiceAudio = null;
    }
    this.audio?.setDucking(false);
  }

  _closeCardToTree() {
    this._stopVoiceNote();
    this.el.cardOverlay.classList.add('is-hidden');
    this.scene.setInteractionEnabled(true);
    this.scene.resetCamera();
  }

  showToast(message, duration = 3000) {
    clearTimeout(this.toastTimer);
    this.el.toast.textContent = message;
    this.el.toast.classList.add('is-visible');
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, duration);
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const app = new ChristmasApp();
app.init();
