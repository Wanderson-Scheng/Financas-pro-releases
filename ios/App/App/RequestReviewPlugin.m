#import <Capacitor/Capacitor.h>

CAP_PLUGIN(RequestReviewPlugin, "RequestReview",
    CAP_PLUGIN_METHOD(request, CAPPluginReturnPromise);
)
