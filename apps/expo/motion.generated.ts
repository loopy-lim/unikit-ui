import type { MotionStylesheet } from "@unikit-bridge/ui/motion";

const stylesheet: MotionStylesheet = {
  "keyframes": {
    "unikit-travel": {
      "0%": {
        "transform": [
          {
            "translateX": 0
          }
        ]
      },
      "100%": {
        "transform": [
          {
            "translateX": 128
          }
        ]
      }
    }
  },
  "classes": [
    {
      "name": "motion-travel",
      "style": {
        "animationName": "unikit-travel",
        "animationDuration": 1000,
        "animationTimingFunction": "linear",
        "animationDelay": 0,
        "animationIterationCount": "infinite",
        "animationDirection": "alternate",
        "animationFillMode": "none",
        "animationPlayState": "running"
      }
    },
    {
      "name": "motion-fade",
      "style": {
        "transitionProperty": [
          "opacity"
        ],
        "transitionDuration": [
          600
        ],
        "transitionDelay": [
          0
        ],
        "transitionTimingFunction": [
          "ease-in-out"
        ]
      }
    }
  ]
};

export default stylesheet;
