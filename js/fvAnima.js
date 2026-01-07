export default class fvAnima {
    constructor() {
        this.easing = 'cubic-bezier(0.16, 1, 0.3, 1)';
        this.init()
    }

    init() {
        this.html = document.querySelector('html')
        this.wrapper = document.querySelector(".fv__copy__txt")
        this.txt = [...document.querySelectorAll(".fv__txt")]
        this.line = [...document.querySelectorAll('.line')]

        if (!this.wrapper || !this.txt || !this.line) return

        this.html.classList.add('loaded')
        this.animate()
    }

    animate() {
        // line
        gsap.to(this.line, {
            scaleX: 1,
            duration: 0.4,
            ease: this.easing,
            stagger: 0.28
        })

        // txt
        gsap.to(this.txt, {
            y: 0,
            duration: 0.3,
            ease: 'cubic-bezier(.8,0,.2,1)',
            delay: 1.6,
        })
    }
}