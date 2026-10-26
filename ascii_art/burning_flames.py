"""
Multi-frame animated fire and burning flames in pure ANSI terminal escape codes.
Used for Ex-Girlfriend / Rage / Severed connection letters.
"""

FLAME_FRAME_1 = r"""
           (  .      )
           )           (              )
                 .  '   .   '  .  '  .
        (    , )       (.   )  (   ',    )
         .' ) ( . )    ,  ( ,     )   ( .
      ). , ( .   (  ) ( , ')  . (  ,  )   )
     (_,)接触(_,)_(_,)_(_,)_(_,)_(_,)_(_,)
"""

FLAME_FRAME_2 = r"""
                 (  .      )
           )           (              )
        .       .  '   .   '  .  '  .
        (    , )       (.   )  (   ',    )
         .' ) ( . )    ,  ( ,     )   ( .
      ). , ( .   (  ) ( , ')  . (  ,  )   )
     (_,)🔥(_,)_(_,)_(_,)_(_,)_(_,)_(_,)
"""


def get_fire_animation_bash() -> str:
    """Generates a self-contained bash sequence rendering rising flames and burning connection."""
    return """
    for f in {1..4}; do
        clear
        printf "\\033[38;5;196m"
        cat << "EOF_F1"
           (  .      )
           )           (              )
                 .  '   .   '  .  '  .
        (    , )       (.   )  (   ',    )
         .' ) ( . )    ,  ( ,     )   ( .
      ). , ( .   (  ) ( , ')  . (  ,  )   )
     (_,)___(_,)_(_,)_(_,)_(_,)_(_,)_(_,)
EOF_F1
        sleep 0.12
        clear
        printf "\\033[38;5;208m"
        cat << "EOF_F2"
                 (  .      )
           )           (              )
        .       .  '   .   '  .  '  .
        (    , )       (.   )  (   ',    )
         .' ) ( . )    ,  ( ,     )   ( .
      ). , ( .   (  ) ( , ')  . (  ,  )   )
     (_,)_(_,)_(_,)_(_,)_(_,)_(_,)_(_,)_
EOF_F2
        sleep 0.12
    done
    sleep 0.2
"""


if __name__ == "__main__":
    print(FLAME_FRAME_1)
