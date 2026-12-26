// Wind Island. Godot 4.8 bridge to the game simulation, no DOM, JIT or OS bindings.
#include "gdextension_interface.h"
#include "quickjs.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef union { uint64_t buf[8]; double align; } Slot;
#define API(X) \
 X(StringNameNewWithLatin1Chars,string_name_new_with_latin1_chars) \
 X(VariantGetPtrConstructor,variant_get_ptr_constructor) \
 X(VariantGetPtrDestructor,variant_get_ptr_destructor) \
 X(GetVariantFromTypeConstructor,get_variant_from_type_constructor) \
 X(GetVariantToTypeConstructor,get_variant_to_type_constructor) \
 X(StringToUtf8Chars,string_to_utf8_chars) \
 X(ClassdbConstructObject2,classdb_construct_object2) \
 X(ObjectSetInstance,object_set_instance) \
 X(ClassdbRegisterExtensionClass6,classdb_register_extension_class6) \
 X(ClassdbRegisterExtensionClassMethod,classdb_register_extension_class_method) \
 X(ClassdbUnregisterExtensionClass,classdb_unregister_extension_class) \
 X(VariantCall,variant_call) X(VariantDestroy,variant_destroy) \
 X(PackedByteArrayOperatorIndex,packed_byte_array_operator_index)
#define DECL(T,s) static GDExtensionInterface##T s;
API(DECL)
static Slot klass,parent,resize,name,empty,arg,hint;
static GDExtensionClassLibraryPtr lib;
typedef struct { JSRuntime *rt; JSContext *ctx; JSValue step; } World;
#define BYTES GDEXTENSION_VARIANT_TYPE_PACKED_BYTE_ARRAY
#define STR GDEXTENSION_VARIANT_TYPE_STRING
#define SN GDEXTENSION_VARIANT_TYPE_STRING_NAME
#define INT GDEXTENSION_VARIANT_TYPE_INT
static void result(void *ret,const void *ptr,int64_t n){
 Slot a,v,size,tmp,out;
 variant_get_ptr_constructor(BYTES,0)(&a,NULL);
 get_variant_from_type_constructor(BYTES)(&v,&a);
 variant_get_ptr_destructor(BYTES)(&a);
 get_variant_from_type_constructor(INT)(&size,&n);
 const void *args[]={&size}; GDExtensionCallError err={0};
 variant_call(&v,&resize,args,1,&tmp,&err);
 variant_destroy(&tmp);variant_destroy(&size);
 get_variant_to_type_constructor(BYTES)(&out,&v);variant_destroy(&v);
 if(n>0 && !err.error){uint8_t *dst=packed_byte_array_operator_index(&out,0);if(dst)memcpy(dst,ptr,n);}
 get_variant_from_type_constructor(BYTES)(ret,&out);
 variant_get_ptr_destructor(BYTES)(&out);
}
// Split the interleaved simulation stream in native code. The two Variant
// packets contain only counted POD arrays, never object/resource references.
static JSValue pack_mesh(JSContext *ctx, JSValueConst self, int argc, JSValueConst *av) {
 if(!argc)return JS_EXCEPTION;
 size_t off,len,elem,size;
 JSValue owner=JS_GetTypedArrayBuffer(ctx,av[0],&off,&len,&elem);
 if(JS_IsException(owner))return owner;
 uint8_t *raw=JS_GetArrayBuffer(ctx,&size,owner);
 if(!raw||off>size||len>size-off||elem!=4||len%28||len>64000000){
  JS_FreeValue(ctx,owner);return JS_ThrowTypeError(ctx,"Invalid vertex stream");
 }
 const uint32_t *src=(uint32_t*)(raw+off);
 uint32_t n=len/28,*p=js_malloc(ctx,len+16);
 if(!p){JS_FreeValue(ctx,owner);return JS_EXCEPTION;}
 p[0]=36;p[1]=n;p[2+3*n]=37;p[3+3*n]=n;
 uint32_t *pos=p+2,*col=p+4+n*3;
 for(unsigned i=0;i<n;i++,src+=7,pos+=3,col+=4){
  memcpy(pos,src,12);memcpy(col,src+3,16);
 }
 JS_FreeValue(ctx,owner);
 JSValue result=JS_NewArrayBufferCopy(ctx,(uint8_t*)p,len+16);
 js_free(ctx,p);return result;
}
static void invoke(void *ud,void *instance,const void *const *args,int64_t argc,void *ret,GDExtensionCallError *err){
 World *w=instance;JSContext *c=w->ctx;
 err->error=GDEXTENSION_CALL_OK;
 if(argc!=1){err->error=GDEXTENSION_CALL_ERROR_INVALID_ARGUMENT;return;}
 Slot str;get_variant_to_type_constructor(STR)(&str,(void*)args[0]);
 int64_t len=string_to_utf8_chars(&str,NULL,0);
 char *s=malloc(len+1);if(!s){result(ret,NULL,0);variant_get_ptr_destructor(STR)(&str);return;}
 string_to_utf8_chars(&str,s,len);s[len]=0;variant_get_ptr_destructor(STR)(&str);
 JSValue v;
 if(JS_IsUndefined(w->step)){
  v=JS_Eval(c,s,len,"wind.kernel",JS_EVAL_TYPE_GLOBAL);
  if(!JS_IsException(v)){JSValue g=JS_GetGlobalObject(c);w->step=JS_GetPropertyStr(c,g,"windStep");JS_FreeValue(c,g);}
 }else{
  JSValue a=JS_NewStringLen(c,s,len);v=JS_Call(c,w->step,JS_UNDEFINED,1,&a);JS_FreeValue(c,a);
 }
 free(s);
 if(JS_IsException(v)){
  JSValue e=JS_GetException(c),stack=JS_GetPropertyStr(c,e,"stack");
  const char *m=JS_ToCString(c,e),*trace=JS_ToCString(c,stack);
  fprintf(stderr,"Wind kernel: %s\n%s\n",m,trace);fflush(stderr);
  JS_FreeCString(c,m);JS_FreeCString(c,trace);JS_FreeValue(c,e);JS_FreeValue(c,stack);
  result(ret,NULL,0);
 }else if(JS_IsObject(v)){
  size_t n=0;uint8_t *bytes=JS_GetArrayBuffer(c,&n,v);
  result(ret,bytes,bytes?n:0);
 }else{
  size_t n=0;const char *m=JS_ToCStringLen(c,&n,v);result(ret,m,m?n:0);JS_FreeCString(c,m);
 }
 JS_FreeValue(c,v);
}
static void *make(void *ud,GDExtensionBool notify){
 World *w=calloc(1,sizeof(*w));w->rt=JS_NewRuntime();JS_SetMaxStackSize(w->rt,1024*1024);
 JS_SetMemoryLimit(w->rt,320*1024*1024);w->ctx=JS_NewContext(w->rt);w->step=JS_UNDEFINED;
 JSValue global=JS_GetGlobalObject(w->ctx);
 JS_SetPropertyStr(w->ctx,global,"meshPack",JS_NewCFunction(w->ctx,pack_mesh,"meshPack",1));JS_FreeValue(w->ctx,global);
 void *obj=classdb_construct_object2(&parent);object_set_instance(obj,&klass,w);return obj;
}
static void drop(void *ud,void *inst){
 World *w=inst;JS_FreeValue(w->ctx,w->step);JS_FreeContext(w->ctx);JS_FreeRuntime(w->rt);free(w);
}
static void init(void *ud,GDExtensionInitializationLevel level){
 if(level!=GDEXTENSION_INITIALIZATION_SCENE)return;
 #define NAME(slot,label) string_name_new_with_latin1_chars(&slot,label,0)
 NAME(klass,"WindKernel");NAME(parent,"Object");NAME(resize,"resize");NAME(name,"exchange");NAME(empty,"");NAME(arg,"message");
 variant_get_ptr_constructor(STR,0)(&hint,NULL);
 GDExtensionClassCreationInfo6 c={0};c.is_exposed=1;c.create_instance_func=make;c.free_instance_func=drop;
 classdb_register_extension_class6(lib,&klass,&parent,&c);
 GDExtensionPropertyInfo a={STR,&arg,&empty,0,&hint,6},r={BYTES,&empty,&empty,0,&hint,6};
 GDExtensionClassMethodArgumentMetadata meta=0;
 GDExtensionClassMethodInfo info={0};info.name=&name;info.call_func=invoke;info.method_flags=1;
 info.has_return_value=1;info.return_value_info=&r;info.argument_count=1;info.arguments_info=&a;info.arguments_metadata=&meta;
 classdb_register_extension_class_method(lib,&klass,&info);
}
static void quit(void *ud,GDExtensionInitializationLevel level){
 if(level!=GDEXTENSION_INITIALIZATION_SCENE)return;
 classdb_unregister_extension_class(lib,&klass);
 Slot *names[]={&klass,&parent,&resize,&name,&empty,&arg};
 for(int i=0;i<6;i++)variant_get_ptr_destructor(SN)(names[i]);
 variant_get_ptr_destructor(STR)(&hint);
}
__attribute__((visibility("default"))) GDExtensionBool wind_init(GDExtensionInterfaceGetProcAddress get,GDExtensionClassLibraryPtr l,GDExtensionInitialization *i){
 #define GET(T,s) s=(GDExtensionInterface##T)get(#s);if(!s)return 0;
 API(GET)
 lib=l;i->initialize=init;i->deinitialize=quit;i->minimum_initialization_level=GDEXTENSION_INITIALIZATION_SCENE;return 1;
}
