# LivePad SDK 1
Chỉ dùng hieuikika/livepad_game_store hoặc hieuikika/livepad_store_lock. Không trùng ID giữa hai kho. Cập nhật games/<id>/src, release.json và catalog.json. Giữ riêng mã nguồn, tài nguyên được phép phân phối và gói ZIP. Không thêm khóa ký hay token.
ZIP có game.json và index.html ở gốc. Khớp id, version, sdkVersion, orientation, entry, actions với catalog. window.LivePadGame.dispatch({action,count,eventId}) trả đồng bộ {ok:true} hoặc {ok:false,reason:'...'}. Kiểm tra action, giới hạn count, chống lặp eventId. Thử trên Android trước khi phát hành.
Tag <id>-v<version>, ZIP <id>-<version>.zip. Kiểm tra SHA-256 và sizeBytes trước khi cập nhật danh mục. Không đưa APK vào danh mục ZIP.
