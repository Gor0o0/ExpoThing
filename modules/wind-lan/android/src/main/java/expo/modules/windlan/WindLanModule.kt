package expo.modules.windlan

import android.os.Build
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise
import expo.modules.interfaces.permissions.Permissions

/** Android-only local Expo module; native sockets and secure randomness, shared JS room rules. */
class WindLanModule : Module() {
  private val transport = LanTransport { kind, id, data ->
    sendEvent("onLanEvent", mapOf("kind" to kind, "id" to id, "data" to data))
  }
  private val lanPermission = "android.permission.ACCESS_LOCAL_NETWORK"
  private val context get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  private fun permissionRequired() = Build.VERSION.SDK_INT >= 37 && context.applicationInfo.targetSdkVersion >= 37
  private fun requireLocalNetwork() {
    if (permissionRequired() &&
        context.checkSelfPermission(lanPermission) != PackageManager.PERMISSION_GRANTED)
      throw SecurityException("Local network permission denied")
  }
  override fun definition() = ModuleDefinition {
    Name("WindLan")
    Events("onLanEvent")
    Function("addresses") { LanTransport.addresses() }
    Function("token") { transport.token() }
    Function("code") { transport.code() }
    Function("needsPermission") { permissionRequired() }
    AsyncFunction("requestPermission") { promise: Promise ->
      if (!permissionRequired()) {
        promise.resolve(mapOf("granted" to true))
      } else {
        Permissions.askForPermissionsWithPermissionsManager(appContext.permissions, promise, lanPermission)
      }
    }
    AsyncFunction("start") { host: String, port: Int ->
      requireLocalNetwork()
      transport.start(host, port)
    }
    Function("send") { id: Int, raw: String -> transport.send(id, raw) }
    Function("close") { id: Int, code: Int, reason: String -> transport.close(id, code, reason) }
    AsyncFunction("stopHost") { transport.stopHost() }
    AsyncFunction("connect") { id: Int, url: String ->
      requireLocalNetwork()
      transport.connect(id, url)
    }
    Function("clientSend") { id: Int, raw: String -> transport.clientSend(id, raw) }
    Function("clientClose") { id: Int -> transport.clientClose(id) }
    OnActivityEntersBackground {
      transport.stopAll()
      sendEvent("onLanEvent", mapOf("kind" to "suspended", "id" to 0, "data" to ""))
    }
    OnDestroy { transport.stopAll() }
  }
}
